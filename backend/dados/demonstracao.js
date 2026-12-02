const { indicePessoal } = require("../utils/dadosPessoais")
const { randomBytes } = require("node:crypto")
const { Op } = require("sequelize")
const {
	Usuario, Endereco, Pedido, ItemPedido, Entrega, Favorito, Avaliacao, Carrinho
} = require("../models/rel")
const { resumirSenha } = require("../utils/criptografia")
const { moverEstoque } = require("../utils/estoque")
const { paraCentavos, paraReais } = require("../utils/dinheiro")

const locais = [
	{ cep: "01001000", logradouro: "Praça da Sé", bairro: "Sé", cidade: "São Paulo", estado: "SP" },
	{ cep: "20040002", logradouro: "Rua da Assembleia", bairro: "Centro", cidade: "Rio de Janeiro", estado: "RJ" },
	{ cep: "80020000", logradouro: "Rua XV de Novembro", bairro: "Centro", cidade: "Curitiba", estado: "PR" },
	{ cep: "30140071", logradouro: "Avenida Afonso Pena", bairro: "Centro", cidade: "Belo Horizonte", estado: "MG" }
]

const nomes = [
	"Ana Demo", "Bruno Demo", "Camila Demo", "Diego Demo", "Elisa Demo", "Felipe Demo",
	"Giovana Demo", "Hugo Demo", "Isabela Demo", "João Demo", "Laura Demo", "Marcos Demo"
]

const situacoes = {
	PENDENTE: "PREPARANDO", PAGO: "PREPARANDO", ENVIADO: "EM_TRANSITO",
	ENTREGUE: "ENTREGUE", CANCELADO: "CANCELADA"
}

function cpfDemonstracao(indice) {
	let cpf = String(821450170 + indice)
	for (let passo = 0; passo < 2; passo++) {
		const soma = [...cpf].reduce((total, algarismo, posicao) => total + Number(algarismo) * (cpf.length + 1 - posicao), 0)
		const resto = (soma * 10) % 11
		cpf += resto === 10 ? 0 : resto
	}
	return cpf
}

async function cadastrarCliente(indice, senha, transacao) {
	const email = `cliente${indice + 1}@rewind.example`
	const cpf = cpfDemonstracao(indice)
	const existente = await Usuario.findOne({ where: { [Op.or]: [{ emailIndice: indicePessoal("email", email) }, { cpfIndice: indicePessoal("cpf", cpf) }] }, transaction: transacao })
	if (existente && (existente.email !== email || existente.cpf !== cpf || existente.tipo !== "user")) return null
	const usuario = existente || await Usuario.create({
		nome: nomes[indice], email, cpf, senha, tipo: "user"
	}, { transaction: transacao })
	const endereco = { ...locais[indice % locais.length], numero: String(100 + indice * 10) }
	await Endereco.findOrCreate({
		where: { idUsuario: usuario.codUsuario, principal: true },
		defaults: { ...endereco, apelido: "Casa", complemento: null },
		transaction: transacao
	})
	const enderecos = await Endereco.findAll({ where: { idUsuario: usuario.codUsuario }, transaction: transacao })
	if (!enderecos.some((registro) => registro.apelido === "Trabalho")) {
		await Endereco.create({
			...locais[(indice + 1) % locais.length], idUsuario: usuario.codUsuario,
			apelido: "Trabalho", numero: "200", principal: false
		}, { transaction: transacao })
	}
	return { idUsuario: usuario.codUsuario, endereco }
}

function dataApos(data, dias) {
	return new Date(data.getTime() + dias * 86400000)
}

async function cadastrarPedido(cliente, itens, status, data, cupom, transacao) {
	if (itens.some(({ produto, quantidade }) => produto.estoque < quantidade)) return false

	const subtotal = itens.reduce((total, { produto, quantidade }) => total + paraCentavos(produto.preco) * quantidade, 0)
	const aplicarCupom = cupom?.ativo && cupom.usos > 0 && cupom.validade >= data
	const desconto = aplicarCupom ? Math.round(subtotal * Number(cupom.desconto) / 100) : 0
	const [pedido, criado] = await Pedido.findOrCreate({
		where: { idUsuario: cliente.idUsuario, createdAt: data },
		defaults: {
			valor_total: paraReais(subtotal - desconto), desconto: paraReais(desconto),
			codigo_cupom: aplicarCupom ? cupom.codigo : null, status
		},
		transaction: transacao
	})
	if (!criado) return false

	for (const { produto, quantidade } of itens) {
		await ItemPedido.create({
			idPedido: pedido.codPedido, idProduto: produto.codProduto, quantidade, preco_unitario: produto.preco
		}, { transaction: transacao })
		await moverEstoque(produto, -quantidade, "VENDA", transacao)
		if (status === "CANCELADO") await moverEstoque(produto, quantidade, "CANCELAMENTO", transacao)
	}
	if (aplicarCupom && status !== "CANCELADO") {
		await cupom.update({ usos: cupom.usos - 1 }, { transaction: transacao })
	}

	const enviado = ["ENVIADO", "ENTREGUE"].includes(status)
	await Entrega.create({
		...cliente.endereco, idPedido: pedido.codPedido, status: situacoes[status],
		previsao_entrega: dataApos(data, 7).toISOString().slice(0, 10),
		data_envio: enviado ? dataApos(data, 1) : null,
		data_entrega: status === "ENTREGUE" ? dataApos(data, 4) : null,
		codigo_rastreio: enviado ? `DEMO-${pedido.codPedido}` : null
	}, { transaction: transacao })

	if (status === "ENTREGUE") {
		await Avaliacao.findOrCreate({
			where: { idUsuario: cliente.idUsuario, idProduto: itens[0].produto.codProduto },
			defaults: { nota: 4 + cliente.idUsuario % 2, comentario: "Pedido de demonstração recebido em boas condições." },
			transaction: transacao
		})
	}
	return true
}

async function carregarDemonstracao(produtos, cupom, transacao) {
	const disponiveis = produtos.filter((produto) => produto.ativo && produto.estoque >= 2)
	const senha = await resumirSenha(process.env.SENHA_CLIENTE_DEMO || randomBytes(24).toString("hex"))
	const estados = Object.keys(situacoes)
	let pedidosCriados = 0
	let clientes = 0

	for (let indice = 0; indice < nomes.length; indice++) {
		const cliente = await cadastrarCliente(indice, senha, transacao)
		if (!cliente) continue
		clientes++
		if (disponiveis.length < 2) continue

		const selecionar = (deslocamento) => disponiveis[deslocamento % disponiveis.length]
		const favorito = selecionar(indice * 4)
		await Favorito.findOrCreate({
			where: { idUsuario: cliente.idUsuario, idProduto: favorito.codProduto }, transaction: transacao
		})
		await Carrinho.findOrCreate({
			where: { idUsuario: cliente.idUsuario },
			defaults: { itens: [{ idProduto: favorito.codProduto, quantidade: 1 }] }, transaction: transacao
		})

		for (let compra = 0; compra < 4; compra++) {
			const posicao = (indice * 4 + compra) * 7
			const itens = [
				{ produto: selecionar(posicao), quantidade: 1 },
				{ produto: selecionar(posicao + 1), quantidade: 1 }
			]
			const data = new Date(Date.UTC(2026, 5 + compra, indice + 1, 15))
			const status = estados[(indice + compra) % estados.length]
			if (await cadastrarPedido(cliente, itens, status, data, compra % 2 === 0 ? cupom : null, transacao)) pedidosCriados++
		}
	}

	return { clientes, pedidosCriados }
}

module.exports = carregarDemonstracao
