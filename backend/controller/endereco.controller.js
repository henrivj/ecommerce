const servicoEndereco = require("../services/endereco.service")
const responder = require("../utils/responder")

const listar = responder(requisicao => servicoEndereco.listar(requisicao.bearer))

const buscarPorId = responder(requisicao => servicoEndereco.buscarPorId(requisicao.bearer, requisicao.params.id))

const cadastrar = responder(requisicao => servicoEndereco.cadastrar(requisicao.bearer, requisicao.body), 201)

const atualizar = responder(requisicao => servicoEndereco.atualizar(requisicao.bearer, requisicao.params.id, requisicao.body))

const definirPrincipal = responder(requisicao => servicoEndereco.definirPrincipal(requisicao.bearer, requisicao.params.id))

const excluir = responder(requisicao => servicoEndereco.excluir(requisicao.bearer, requisicao.params.id), 204)

module.exports = {
	listar,
	buscarPorId,
	cadastrar,
	atualizar,
	definirPrincipal,
	excluir
}
