const { RELACAO_ENTREGA, RELACAO_ITENS, formatar, dataPrevista } = require("../utils/dadosPedido")
const { buscarProdutoTravado, moverEstoque } = require("../utils/estoque")
const { Op } = require("sequelize")
const conexao = require("../db/conn")
const { Pedido, ItemPedido, Produto, Cupom, Usuario, Endereco, Entrega } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const { paraCentavos, paraReais } = require("../utils/dinheiro")
const { normalizarItens } = require("../utils/itens")
const ehAdmin = require("../utils/ehAdmin")
const servicoCupom = require("./cupom.service")

const STATUS = ["PENDENTE", "PAGO", "ENVIADO", "ENTREGUE", "CANCELADO"]

const TRANSICOES = {
	PENDENTE: ["PAGO", "CANCELADO"],
	PAGO: ["ENVIADO", "CANCELADO"],
	ENVIADO: ["ENTREGUE"],
	ENTREGUE: [],
	CANCELADO: []
}

async function devolverEstoqueECupom(pedido, transacao) {
	const itens = await ItemPedido.findAll({ where: { idPedido: pedido.codPedido }, order: [["idProduto", "ASC"]], transaction: transacao })

	for (const item of itens) {
		const produto = await buscarProdutoTravado(item.idProduto, transacao)
		await moverEstoque(produto, item.quantidade, "CANCELAMENTO", transacao)
	}

	if (pedido.codigo_cupom) {
		await Cupom.increment("usos", { by: 1, where: { codigo: pedido.codigo_cupom }, transaction: transacao })
	}
}

async function enderecoDeEntrega(idUsuario, idEndereco, transacao) {
	let endereco
	if (idEndereco !== undefined && idEndereco !== null && idEndereco !== "") {
		const id = Number(idEndereco)
		if (!Number.isInteger(id) || id <= 0) throw new ErroAplicacao("idEndereco inválido")
		endereco = await Endereco.findOne({ where: { codEndereco: id, idUsuario }, transaction: transacao })
		if (!endereco) throw new ErroAplicacao("Endereço não encontrado", 404)
	} else {
		endereco = await Endereco.findOne({ where: { idUsuario, principal: true }, transaction: transacao })
		if (!endereco) throw new ErroAplicacao("Cadastre um endereço no seu perfil para finalizar o pedido")
	}
	return endereco
}

async function finalizar(idUsuario, { itens: itensRecebidos, codigo_cupom, idEndereco } = {}) {
	const itens = normalizarItens(itensRecebidos)

	const codPedido = await conexao.transaction(async (t) => {
		const produtos = await Produto.findAll({
			where: { codProduto: itens.map((item) => item.idProduto) },
			order: [["codProduto", "ASC"]],
			transaction: t,
			lock: t.LOCK.UPDATE
		})
		const produtoPorId = new Map(produtos.map((produto) => [produto.codProduto, produto]))

		const problemas = []
		let subtotal = 0
		for (const item of itens) {
			const produto = produtoPorId.get(item.idProduto)
			if (!produto || !produto.ativo) {
				problemas.push(`${produto ? produto.nome : "Um produto"} não está mais disponível`)
			} else if (item.quantidade > produto.estoque) {
				problemas.push(
					produto.estoque === 0
						? `${produto.nome} está sem estoque`
						: `Só temos ${produto.estoque} unidade(s) de ${produto.nome}`
				)
			} else {
				subtotal += paraCentavos(produto.preco) * item.quantidade
			}
		}
		if (problemas.length > 0) {
			throw new ErroAplicacao(`Ajuste seu carrinho: ${problemas.join("; ")}`, 409)
		}

		const endereco = await enderecoDeEntrega(idUsuario, idEndereco, t)

		let desconto = 0
		let codigo = null
		if (codigo_cupom && String(codigo_cupom).trim()) {
			const cupom = await servicoCupom.buscarValido(codigo_cupom, { transaction: t, lock: true })
			desconto = servicoCupom.calcularDescontoCentavos(subtotal, cupom.desconto)
			codigo = cupom.codigo
			await cupom.decrement("usos", { by: 1, transaction: t })
		}

		const pedido = await Pedido.create(
			{
				idUsuario,
				valor_total: paraReais(subtotal - desconto),
				desconto: paraReais(desconto),
				codigo_cupom: codigo,
				status: "PENDENTE"
			},
			{ transaction: t }
		)

		await ItemPedido.bulkCreate(
			itens.map((item) => ({
				idPedido: pedido.codPedido,
				idProduto: item.idProduto,
				quantidade: item.quantidade,
				preco_unitario: produtoPorId.get(item.idProduto).preco
			})),
			{ transaction: t }
		)

		for (const item of itens) {
			await moverEstoque(produtoPorId.get(item.idProduto), -item.quantidade, "VENDA", t)
		}

		await Entrega.create(
			{
				idPedido: pedido.codPedido,
				status: "PREPARANDO",
				previsao_entrega: dataPrevista(),
				cep: endereco.cep,
				logradouro: endereco.logradouro,
				numero: endereco.numero,
				complemento: endereco.complemento,
				bairro: endereco.bairro,
				cidade: endereco.cidade,
				estado: endereco.estado
			},
			{ transaction: t }
		)

		return pedido.codPedido
	})

	return buscarPorId(codPedido)
}

async function buscarPorId(id, idSolicitante = null) {
	const pedido = await Pedido.findByPk(id, {
		include: [RELACAO_ITENS, RELACAO_ENTREGA, { model: Usuario, as: "usuario", attributes: ["codUsuario", "nome", "email"] }]
	})

	const podeVer =
		idSolicitante === null || (pedido && (pedido.idUsuario === idSolicitante || (await ehAdmin(idSolicitante))))
	if (!pedido || !podeVer) {
		throw new ErroAplicacao("Pedido não encontrado", 404)
	}

	return formatar(pedido)
}

async function listarDoUsuario(idUsuario) {
	const pedidos = await Pedido.findAll({
		where: { idUsuario },
		include: [RELACAO_ITENS, RELACAO_ENTREGA],
		order: [["createdAt", "DESC"], ["codPedido", "DESC"]]
	})
	return pedidos.map(formatar)
}

async function listarTodos({ status } = {}) {
	const condicoes = {}
	if (status !== undefined) {
		const s = String(status).toUpperCase()
		if (!STATUS.includes(s)) throw new ErroAplicacao(`Status inválido. Use: ${STATUS.join(", ")}`)
		condicoes.status = s
	}

	const pedidos = await Pedido.findAll({
		where: condicoes,
		include: [RELACAO_ITENS, RELACAO_ENTREGA, { model: Usuario, as: "usuario", attributes: ["codUsuario", "nome", "email"] }],
		order: [["createdAt", "DESC"], ["codPedido", "DESC"]]
	})
	return pedidos.map(formatar)
}

const ENTREGA_DO_PEDIDO = {
	ENVIADO: "EM_TRANSITO",
	ENTREGUE: "ENTREGUE",
	CANCELADO: "CANCELADA"
}

async function mudarStatus(id, novoStatus, { idUsuarioDono = null, dadosEntrega = {} } = {}) {
	await conexao.transaction(async (t) => {
		const pedido = await Pedido.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE })

		if (!pedido || (idUsuarioDono !== null && pedido.idUsuario !== idUsuarioDono)) {
			throw new ErroAplicacao("Pedido não encontrado", 404)
		}

		if (idUsuarioDono !== null && pedido.status !== "PENDENTE") {
			throw new ErroAplicacao("Só dá para cancelar pedidos que ainda estão pendentes", 409)
		}

		if (!TRANSICOES[pedido.status].includes(novoStatus)) {
			throw new ErroAplicacao(`Não é possível mudar um pedido ${pedido.status} para ${novoStatus}`, 409)
		}

		if (novoStatus === "CANCELADO") {
			await devolverEstoqueECupom(pedido, t)
		}

		await pedido.update({ status: novoStatus }, { transaction: t })

		const statusEntrega = ENTREGA_DO_PEDIDO[novoStatus]
		if (statusEntrega) {
			const entrega = await Entrega.findOne({ where: { idPedido: pedido.codPedido }, transaction: t })
			if (entrega) {
				const agora = new Date()
				const campos = { ...dadosEntrega, status: statusEntrega }
				if (statusEntrega === "EM_TRANSITO") campos.data_envio = agora
				if (statusEntrega === "ENTREGUE") {
					campos.data_entrega = agora
					if (!entrega.data_envio) campos.data_envio = agora
				}
				await entrega.update(campos, { transaction: t })
			}
		}
	})

	return buscarPorId(id)
}

async function atualizarStatus(id, { status }) {
	const s = String(status ?? "").toUpperCase()
	if (!STATUS.includes(s)) {
		throw new ErroAplicacao(`Status inválido. Use: ${STATUS.join(", ")}`)
	}
	return mudarStatus(id, s)
}

async function cancelarPeloUsuario(idUsuario, id) {
	return mudarStatus(id, "CANCELADO", { idUsuarioDono: idUsuario })
}

module.exports = {
	finalizar,
	buscarPorId,
	listarDoUsuario,
	listarTodos,
	atualizarStatus,
	cancelarPeloUsuario,
	mudarStatus
}
