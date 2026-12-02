const { lerCampos } = require("../utils/dadosEndereco")
const conexao = require("../db/conn")
const { Endereco } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")

const MAX_ENDERECOS = 10

function paraId(valor) {
	const id = Number(valor)
	if (!Number.isInteger(id) || id <= 0) throw new ErroAplicacao("id do endereço inválido")
	return id
}

async function buscarDoUsuario(idUsuario, idEndereco, transacao) {
	const endereco = await Endereco.findOne({
		where: { codEndereco: paraId(idEndereco), idUsuario },
		transaction: transacao,
		lock: transacao ? transacao.LOCK.UPDATE : undefined
	})
	if (!endereco) throw new ErroAplicacao("Endereço não encontrado", 404)
	return endereco
}

function desmarcarOutros(idUsuario, transacao) {
	return Endereco.update({ principal: false }, { where: { idUsuario, principal: true }, transaction: transacao })
}

async function listar(idUsuario) {
	return Endereco.findAll({
		where: { idUsuario },
		order: [["principal", "DESC"], ["codEndereco", "ASC"]]
	})
}

async function buscarPorId(idUsuario, idEndereco) {
	return buscarDoUsuario(idUsuario, idEndereco)
}

async function cadastrar(idUsuario, corpo) {
	const campos = lerCampos(corpo)

	return conexao.transaction(async (t) => {
		const total = await Endereco.count({ where: { idUsuario }, transaction: t })
		if (total >= MAX_ENDERECOS) {
			throw new ErroAplicacao(`Você pode ter no máximo ${MAX_ENDERECOS} endereços`, 409)
		}

		const principal = total === 0 || corpo?.principal === true
		if (principal) await desmarcarOutros(idUsuario, t)

		return Endereco.create({ ...campos, idUsuario, principal }, { transaction: t })
	})
}

async function atualizar(idUsuario, idEndereco, corpo) {
	const campos = lerCampos(corpo, { parcial: true })

	return conexao.transaction(async (t) => {
		const endereco = await buscarDoUsuario(idUsuario, idEndereco, t)

		if (corpo?.principal === true && !endereco.principal) {
			await desmarcarOutros(idUsuario, t)
			campos.principal = true
		}

		await endereco.update(campos, { transaction: t })
		return endereco
	})
}

async function definirPrincipal(idUsuario, idEndereco) {
	return atualizar(idUsuario, idEndereco, { principal: true })
}

async function excluir(idUsuario, idEndereco) {
	await conexao.transaction(async (t) => {
		const endereco = await buscarDoUsuario(idUsuario, idEndereco, t)
		const eraPrincipal = endereco.principal
		await endereco.destroy({ transaction: t })

		if (eraPrincipal) {
			const proximo = await Endereco.findOne({
				where: { idUsuario },
				order: [["codEndereco", "ASC"]],
				transaction: t
			})
			if (proximo) await proximo.update({ principal: true }, { transaction: t })
		}
	})
}

module.exports = {
	listar,
	buscarPorId,
	cadastrar,
	atualizar,
	definirPrincipal,
	excluir
}
