const { paraData } = require("../utils/datas")
const { Entrega, Pedido } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const servicoPedido = require("./pedido.service")

const STATUS = ["PREPARANDO", "EM_TRANSITO", "ENTREGUE", "CANCELADA"]

const PEDIDO_DA_ENTREGA = {
	EM_TRANSITO: "ENVIADO",
	ENTREGUE: "ENTREGUE",
	CANCELADA: "CANCELADO"
}

const RELACAO_PEDIDO = { model: Pedido, as: "pedido", attributes: ["codPedido", "idUsuario", "status", "valor_total", "createdAt"] }

async function listar({ status } = {}) {
	const condicoes = {}
	if (status !== undefined) {
		const s = String(status).toUpperCase()
		if (!STATUS.includes(s)) throw new ErroAplicacao(`Status inválido. Use: ${STATUS.join(", ")}`)
		condicoes.status = s
	}

	return Entrega.findAll({ where: condicoes, include: [RELACAO_PEDIDO], order: [["codEntrega", "DESC"]] })
}

async function buscarPorId(id) {
	const entrega = await Entrega.findByPk(id, { include: [RELACAO_PEDIDO] })
	if (!entrega) throw new ErroAplicacao("Entrega não encontrada", 404)
	return entrega
}

async function atualizar(id, { status, previsao_entrega, codigo_rastreio } = {}) {
	const entrega = await Entrega.findByPk(id)
	if (!entrega) throw new ErroAplicacao("Entrega não encontrada", 404)

	const campos = {}

	if (previsao_entrega !== undefined) {
		campos.previsao_entrega = previsao_entrega === null || previsao_entrega === "" ? null : paraData(previsao_entrega)
	}

	if (codigo_rastreio !== undefined) {
		const codigo = String(codigo_rastreio ?? "").trim()
		if (codigo.length > 50) throw new ErroAplicacao("O código de rastreio pode ter no máximo 50 caracteres")
		campos.codigo_rastreio = codigo || null
	}

	let novoStatus
	if (status !== undefined) {
		novoStatus = String(status).toUpperCase()
		if (!STATUS.includes(novoStatus)) throw new ErroAplicacao(`Status inválido. Use: ${STATUS.join(", ")}`)
	}

	if (novoStatus === undefined && Object.keys(campos).length === 0) {
		throw new ErroAplicacao("Envie pelo menos um campo para atualizar")
	}

	if (novoStatus !== undefined && novoStatus !== entrega.status) {
		const statusPedido = PEDIDO_DA_ENTREGA[novoStatus]
		if (!statusPedido) {
			throw new ErroAplicacao("Uma entrega não pode voltar para PREPARANDO", 409)
		}

		await servicoPedido.mudarStatus(entrega.idPedido, statusPedido, { dadosEntrega: campos })
	} else if (Object.keys(campos).length > 0) {
		await entrega.update(campos)
	}

	return buscarPorId(id)
}

module.exports = { listar, buscarPorId, atualizar }
