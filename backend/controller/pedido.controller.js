const servicoPedido = require("../services/pedido.service")
const responder = require("../utils/responder")

const finalizar = responder(requisicao => servicoPedido.finalizar(requisicao.bearer, requisicao.body), 201)

const meusPedidos = responder(requisicao => servicoPedido.listarDoUsuario(requisicao.bearer))

const buscarPorId = responder(requisicao => servicoPedido.buscarPorId(requisicao.params.id, requisicao.bearer))

const listarTodos = responder(requisicao => servicoPedido.listarTodos(requisicao.query))

const atualizarStatus = responder(requisicao => servicoPedido.atualizarStatus(requisicao.params.id, requisicao.body))

const cancelar = responder(requisicao => servicoPedido.cancelarPeloUsuario(requisicao.bearer, requisicao.params.id))

module.exports = {
	finalizar,
	meusPedidos,
	buscarPorId,
	listarTodos,
	atualizarStatus,
	cancelar
}
