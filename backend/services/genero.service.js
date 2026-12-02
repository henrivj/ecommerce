const { Genero, Produto } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")

async function listar() {
	return Genero.findAll({ order: [["nome", "ASC"]] })
}

async function buscarPorId(id) {
	const genero = await Genero.findByPk(id)
	if (!genero) {
		throw new ErroAplicacao("Gênero não encontrado", 404)
	}
	return genero
}

async function validarNome(nome, idIgnorado = null) {
	const nomeLimpo = String(nome ?? "").trim()
	if (!nomeLimpo) throw new ErroAplicacao("Preencha o nome")
	if (nomeLimpo.length > 100) throw new ErroAplicacao("O nome pode ter no máximo 100 caracteres")

	const existente = await Genero.findOne({ where: { nome: nomeLimpo } })
	if (existente && existente.codGenero !== Number(idIgnorado)) {
		throw new ErroAplicacao("Já existe um gênero com esse nome", 409)
	}
	return nomeLimpo
}

async function cadastrar({ nome }) {
	return Genero.create({ nome: await validarNome(nome) })
}

async function atualizar(id, { nome }) {
	const genero = await buscarPorId(id)
	genero.nome = await validarNome(nome, id)
	await genero.save()
	return genero
}

async function excluir(id) {
	const genero = await buscarPorId(id)

	const total = await Produto.count({ where: { idGenero: genero.codGenero } })
	if (total > 0) {
		throw new ErroAplicacao(`Não é possível excluir: o gênero tem ${total} produto(s). Mova os produtos antes.`, 409)
	}

	await genero.destroy()
}

module.exports = { listar, buscarPorId, cadastrar, atualizar, excluir }
