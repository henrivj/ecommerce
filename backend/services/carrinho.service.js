const conexao = require("../db/conn")
const { Carrinho, Produto } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const { paraCentavos, paraReais } = require("../utils/dinheiro")

const ATRIBUTOS_PRODUTO = ["codProduto", "nome", "preco", "estoque", "imagem_principal", "promocao", "ativo"]

function paraInteiroPositivo(valor, campo) {
	const numero = Number(valor)
	if (!Number.isInteger(numero) || numero <= 0) {
		throw new ErroAplicacao(`${campo} precisa ser um número inteiro maior que zero`)
	}
	return numero
}

async function obterOuCriarCarrinho(idUsuario, transacao) {
	await Carrinho.findOrCreate({ where: { idUsuario }, defaults: { idUsuario, itens: [] }, transaction: transacao })
	return Carrinho.findOne({
		where: { idUsuario },
		transaction: transacao,
		lock: transacao ? transacao.LOCK.UPDATE : undefined
	})
}

const lerItens = (carrinho) => (Array.isArray(carrinho.itens) ? carrinho.itens : [])

function validarEstoque(produto, quantidade) {
	if (quantidade > produto.estoque) {
		throw new ErroAplicacao(
			produto.estoque === 0
				? `${produto.nome} está sem estoque`
				: `Só temos ${produto.estoque} unidade(s) de ${produto.nome} em estoque`,
			409
		)
	}
}

async function ver(idUsuario) {
	const carrinho = await obterOuCriarCarrinho(idUsuario)
	const itens = lerItens(carrinho)

	const produtos = await Produto.findAll({
		where: { codProduto: itens.map((i) => i.idProduto) },
		attributes: ATRIBUTOS_PRODUTO
	})
	const produtoPorId = new Map(produtos.map((p) => [p.codProduto, p.toJSON()]))

	const existentes = itens.filter((i) => produtoPorId.has(i.idProduto))
	if (existentes.length < itens.length) {
		await carrinho.update({ itens: existentes })
	}

	let subtotalCentavos = 0
	let quantidadeItens = 0

	const itensFormatados = existentes.map((item) => {
		const produto = produtoPorId.get(item.idProduto)
		const precoCentavos = paraCentavos(produto.preco)
		const disponivel = produto.ativo && item.quantidade <= produto.estoque
		const subtotalItem = precoCentavos * item.quantidade

		if (disponivel) {
			subtotalCentavos += subtotalItem
			quantidadeItens += item.quantidade
		}

		return {
			idProduto: item.idProduto,
			quantidade: item.quantidade,
			disponivel,
			subtotal: paraReais(subtotalItem),
			produto: { ...produto, preco: paraReais(precoCentavos) }
		}
	})

	return {
		codCarrinho: carrinho.codCarrinho,
		itens: itensFormatados,
		quantidadeItens,
		subtotal: paraReais(subtotalCentavos)
	}
}

async function modificar(idUsuario, alterar) {
	await conexao.transaction(async (t) => {
		const carrinho = await obterOuCriarCarrinho(idUsuario, t)
		const itens = alterar(lerItens(carrinho).map((i) => ({ ...i })))
		await carrinho.update({ itens }, { transaction: t })
	})
	return ver(idUsuario)
}

async function adicionarItem(idUsuario, { idProduto, quantidade = 1 }) {
	const id = paraInteiroPositivo(idProduto, "idProduto")
	const qtd = paraInteiroPositivo(quantidade, "quantidade")

	const produto = await Produto.findByPk(id)
	if (!produto || !produto.ativo) {
		throw new ErroAplicacao("Produto não encontrado", 404)
	}

	return modificar(idUsuario, (itens) => {
		const item = itens.find((i) => i.idProduto === id)
		const novaQuantidade = (item ? item.quantidade : 0) + qtd
		validarEstoque(produto, novaQuantidade)

		if (item) item.quantidade = novaQuantidade
		else itens.push({ idProduto: id, quantidade: qtd })
		return itens
	})
}

const MAX_ITENS_MESCLADOS = 100

async function mesclar(idUsuario, { itens } = {}) {
	if (!Array.isArray(itens) || itens.length === 0) {
		throw new ErroAplicacao("Envie os itens do carrinho")
	}
	if (itens.length > MAX_ITENS_MESCLADOS) {
		throw new ErroAplicacao(`Envie no máximo ${MAX_ITENS_MESCLADOS} itens`)
	}

	const pedidos = new Map()
	for (const item of itens) {
		const id = paraInteiroPositivo(item?.idProduto, "idProduto")
		const qtd = paraInteiroPositivo(item?.quantidade, "quantidade")
		pedidos.set(id, (pedidos.get(id) || 0) + qtd)
	}
	const ids = [...pedidos.keys()].sort((a, b) => a - b)

	const produtos = await Produto.findAll({ where: { codProduto: ids } })
	const produtoPorId = new Map(produtos.map((p) => [p.codProduto, p]))

	let naoAdicionados = []

	const carrinho = await modificar(idUsuario, (atuais) => {
		naoAdicionados = []

		for (const id of ids) {
			const qtd = pedidos.get(id)
			const produto = produtoPorId.get(id)

			if (!produto || !produto.ativo) {
				naoAdicionados.push({ idProduto: id, quantidade: qtd, motivo: "Produto não está mais disponível" })
				continue
			}

			const existente = atuais.find((i) => i.idProduto === id)
			const atual = existente ? existente.quantidade : 0
			const desejada = atual + qtd
			const final = Math.min(desejada, produto.estoque)

			if (final < desejada) {
				naoAdicionados.push({
					idProduto: id,
					nome: produto.nome,
					quantidade: desejada - final,
					motivo:
						produto.estoque === 0
							? `${produto.nome} está sem estoque`
							: `Só temos ${produto.estoque} unidade(s) de ${produto.nome} em estoque`
				})
			}

			if (final <= atual) continue

			if (existente) existente.quantidade = final
			else atuais.push({ idProduto: id, quantidade: final })
		}
		return atuais
	})

	return { ...carrinho, naoAdicionados }
}

async function alterarQuantidade(idUsuario, idProduto, { quantidade }) {
	const id = paraInteiroPositivo(idProduto, "id do produto")
	const qtd = paraInteiroPositivo(quantidade, "quantidade")

	const produto = await Produto.findByPk(id)
	if (!produto || !produto.ativo) {
		throw new ErroAplicacao("Esse produto não está mais disponível. Remova-o do carrinho.", 409)
	}
	validarEstoque(produto, qtd)

	return modificar(idUsuario, (itens) => {
		const item = itens.find((i) => i.idProduto === id)
		if (!item) throw new ErroAplicacao("Item não encontrado no seu carrinho", 404)
		item.quantidade = qtd
		return itens
	})
}

async function removerItem(idUsuario, idProduto) {
	const id = paraInteiroPositivo(idProduto, "id do produto")

	return modificar(idUsuario, (itens) => {
		if (!itens.some((i) => i.idProduto === id)) {
			throw new ErroAplicacao("Item não encontrado no seu carrinho", 404)
		}
		return itens.filter((i) => i.idProduto !== id)
	})
}

async function esvaziar(idUsuario, transacao) {
	const carrinho = await obterOuCriarCarrinho(idUsuario, transacao)
	await carrinho.update({ itens: [] }, { transaction: transacao })
}

module.exports = {
	obterOuCriarCarrinho,
	ver,
	adicionarItem,
	mesclar,
	alterarQuantidade,
	removerItem,
	esvaziar
}
