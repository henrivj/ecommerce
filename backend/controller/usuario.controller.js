const servicoUsuario = require("../services/usuario.service")
const responder = require("../utils/responder")

const cadastrar = responder(requisicao => servicoUsuario.cadastrar(requisicao.body), 201)

const listar = responder(() => servicoUsuario.listar())

const buscarPorNome = responder(requisicao => servicoUsuario.buscarPorNome(requisicao.query.nome))

const buscarPorId = responder(requisicao => servicoUsuario.buscarPorId(requisicao.params.id))

const perfil = responder(requisicao => servicoUsuario.perfil(requisicao.bearer))

const atualizarCompleto = responder(requisicao => servicoUsuario.atualizar(requisicao.params.id, requisicao.body, { completo: true }))

const atualizarParcial = responder(requisicao => servicoUsuario.atualizar(requisicao.params.id, requisicao.body, { completo: false }))

const excluir = responder(requisicao => servicoUsuario.excluir(requisicao.params.id), 204)

const alterarTipo = responder(requisicao => servicoUsuario.alterarTipo(requisicao.params.id, requisicao.body.tipo, requisicao.bearer))

module.exports = {
	alterarTipo,
	cadastrar,
	listar,
	buscarPorNome,
	buscarPorId,
	perfil,
	atualizarCompleto,
	atualizarParcial,
	excluir
}
