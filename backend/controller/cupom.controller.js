const servicoCupom = require("../services/cupom.service")
const responder = require("../utils/responder")

const validar = responder(requisicao => servicoCupom.validar(requisicao.body))

const listar = responder(() => servicoCupom.listar())

const buscarPorId = responder(requisicao => servicoCupom.buscarPorId(requisicao.params.id))

const cadastrar = responder(requisicao => servicoCupom.cadastrar(requisicao.body), 201)

const atualizar = responder(requisicao => servicoCupom.atualizar(requisicao.params.id, requisicao.body))

const excluir = responder(requisicao => servicoCupom.excluir(requisicao.params.id), 204)

module.exports = {
	validar,
	listar,
	buscarPorId,
	cadastrar,
	atualizar,
	excluir
}
