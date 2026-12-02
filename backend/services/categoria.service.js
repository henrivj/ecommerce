const { Op } = require("sequelize")
const { Categoria, Produto } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")

function limparTexto(valor) {
	return String(valor ?? "").trim()
}

async function listar() {
	return Categoria.findAll({ order: [["nome", "ASC"]] })
}

async function buscarPorNome(nome) {
	const termo = limparTexto(nome)
	if (!termo) throw new ErroAplicacao("Informe o nome para buscar")
	if (termo.length > 100) throw new ErroAplicacao("A busca pode ter no máximo 100 caracteres")

	const padrao = `%${termo.replace(/[\\%_]/g, "\\$&")}%`
	return Categoria.findAll({ where: { nome: { [Op.like]: padrao } }, order: [["nome", "ASC"]] })
}

async function buscarPorId(id, { comProdutos = false } = {}) {
	const categoria = await Categoria.findByPk(id, {
		include: comProdutos ? [{ model: Produto, as: "produtos" }] : []
	})
	if (!categoria) {
		throw new ErroAplicacao("Categoria não encontrada", 404)
	}
	return categoria
}

async function garantirNomeLivre(nome, idIgnorado = null) {
	const existente = await Categoria.findOne({ where: { nome } })
	if (existente && existente.codCategoria !== Number(idIgnorado)) {
		throw new ErroAplicacao("Já existe uma categoria com esse nome", 409)
	}
}

async function cadastrar({ nome, descricao }) {
	const nomeLimpo = limparTexto(nome)
	const descricaoLimpa = limparTexto(descricao)

	if (!nomeLimpo || !descricaoLimpa) {
		throw new ErroAplicacao("Preencha nome e descrição")
	}
	if (nomeLimpo.length > 100) {
		throw new ErroAplicacao("O nome pode ter no máximo 100 caracteres")
	}

	await garantirNomeLivre(nomeLimpo)

	return Categoria.create({ nome: nomeLimpo, descricao: descricaoLimpa })
}

async function atualizar(id, { nome, descricao } = {}, { completo = false } = {}) {
	const categoria = await buscarPorId(id)

	if (completo && (nome === undefined || descricao === undefined)) {
		throw new ErroAplicacao("No PUT envie nome e descricao (para alterar só um, use PATCH)")
	}
	if (nome === undefined && descricao === undefined) {
		throw new ErroAplicacao("Envie pelo menos um campo para atualizar")
	}

	if (nome !== undefined) {
		const nomeLimpo = limparTexto(nome)
		if (!nomeLimpo) throw new ErroAplicacao("O nome não pode ficar vazio")
		if (nomeLimpo.length > 100) throw new ErroAplicacao("O nome pode ter no máximo 100 caracteres")
		await garantirNomeLivre(nomeLimpo, id)
		categoria.nome = nomeLimpo
	}

	if (descricao !== undefined) {
		const descricaoLimpa = limparTexto(descricao)
		if (!descricaoLimpa) throw new ErroAplicacao("A descrição não pode ficar vazia")
		categoria.descricao = descricaoLimpa
	}

	await categoria.save()
	return categoria
}

async function excluir(id) {
	const categoria = await buscarPorId(id)

	const totalProdutos = await Produto.count({ where: { idCategoria: categoria.codCategoria } })
	if (totalProdutos > 0) {
		throw new ErroAplicacao(
			`Não é possível excluir: a categoria tem ${totalProdutos} produto(s). Mova ou exclua os produtos antes.`,
			409
		)
	}

	await categoria.destroy()
}

module.exports = {
	listar,
	buscarPorNome,
	buscarPorId,
	cadastrar,
	atualizar,
	excluir
}
