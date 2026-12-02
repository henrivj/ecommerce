const { formatar, normalizarCodigo, paraData, paraPercentual, paraUsos, paraBooleano, calcularDescontoCentavos } = require("../utils/dadosCupom")
const { Cupom, Produto } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const { paraCentavos, paraReais } = require("../utils/dinheiro")
const { normalizarItens } = require("../utils/itens")

async function garantirCodigoLivre(codigo, idIgnorado = null) {
	const existente = await Cupom.findOne({ where: { codigo } })
	if (existente && existente.codCupom !== Number(idIgnorado)) {
		throw new ErroAplicacao("Já existe um cupom com esse código", 409)
	}
}

async function buscarValido(codigo, { transaction: transacao, lock: travar = false } = {}) {
	const cupom = await Cupom.findOne({
		where: { codigo: String(codigo ?? "").trim().toUpperCase() },
		transaction: transacao,
		lock: travar && transacao ? transacao.LOCK.UPDATE : undefined
	})

	if (!cupom) throw new ErroAplicacao("Cupom não encontrado", 404)
	if (!cupom.ativo) throw new ErroAplicacao("Esse cupom não está ativo")
	if (new Date(cupom.validade) < new Date()) throw new ErroAplicacao("Esse cupom expirou")
	if (cupom.usos <= 0) throw new ErroAplicacao("Esse cupom já foi totalmente usado")

	return cupom
}

async function validar({ codigo, itens } = {}) {
	if (!codigo) throw new ErroAplicacao("Informe o código do cupom")

	const lista = normalizarItens(itens)
	const cupom = await buscarValido(codigo)

	const produtos = await Produto.findAll({ where: { codProduto: lista.map((item) => item.idProduto), ativo: true } })
	const precoPorId = new Map(produtos.map((produto) => [produto.codProduto, produto.preco]))

	let subtotal = 0
	for (const item of lista) {
		if (!precoPorId.has(item.idProduto)) {
			throw new ErroAplicacao("Um produto do carrinho não está mais disponível", 409)
		}
		subtotal += paraCentavos(precoPorId.get(item.idProduto)) * item.quantidade
	}

	const desconto = calcularDescontoCentavos(subtotal, cupom.desconto)

	return {
		codigo: cupom.codigo,
		percentual: Number(cupom.desconto),
		subtotal: paraReais(subtotal),
		desconto: paraReais(desconto),
		total: paraReais(subtotal - desconto)
	}
}

async function listar() {
	const cupons = await Cupom.findAll({ order: [["codCupom", "DESC"]] })
	return cupons.map(formatar)
}

async function buscarPorId(id) {
	const cupom = await Cupom.findByPk(id)
	if (!cupom) throw new ErroAplicacao("Cupom não encontrado", 404)
	return cupom
}

async function cadastrar({ codigo, desconto, validade, usos, ativo }) {
	if (codigo === undefined || desconto === undefined || validade === undefined || usos === undefined) {
		throw new ErroAplicacao("Preencha codigo, desconto, validade e usos")
	}

	const dados = {
		codigo: normalizarCodigo(codigo),
		desconto: paraPercentual(desconto),
		validade: paraData(validade),
		usos: paraUsos(usos)
	}
	if (ativo !== undefined) dados.ativo = paraBooleano(ativo)

	await garantirCodigoLivre(dados.codigo)
	return formatar(await Cupom.create(dados))
}

async function atualizar(id, { codigo, desconto, validade, usos, ativo }) {
	const cupom = await buscarPorId(id)
	const dados = {}

	if (codigo !== undefined) {
		dados.codigo = normalizarCodigo(codigo)
		await garantirCodigoLivre(dados.codigo, id)
	}
	if (desconto !== undefined) dados.desconto = paraPercentual(desconto)
	if (validade !== undefined) dados.validade = paraData(validade)
	if (usos !== undefined) dados.usos = paraUsos(usos)
	if (ativo !== undefined) dados.ativo = paraBooleano(ativo)

	if (Object.keys(dados).length === 0) {
		throw new ErroAplicacao("Envie pelo menos um campo para atualizar")
	}

	await cupom.update(dados)
	return formatar(cupom)
}

async function excluir(id) {
	const cupom = await buscarPorId(id)
	await cupom.destroy()
}

module.exports = {
	buscarValido,
	calcularDescontoCentavos,
	validar,
	listar,
	buscarPorId: async (id) => formatar(await buscarPorId(id)),
	cadastrar,
	atualizar,
	excluir
}
