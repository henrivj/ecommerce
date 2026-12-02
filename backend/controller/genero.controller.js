const servicoGenero = require("../services/genero.service")
const responder = require("../utils/responder")

const listar = responder(() => servicoGenero.listar())

const buscarPorId = responder(requisicao => servicoGenero.buscarPorId(requisicao.params.id))

const cadastrar = responder(requisicao => servicoGenero.cadastrar(requisicao.body), 201)

const atualizar = responder(requisicao => servicoGenero.atualizar(requisicao.params.id, requisicao.body))

const excluir = responder(requisicao => servicoGenero.excluir(requisicao.params.id), 204)

module.exports = { listar, buscarPorId, cadastrar, atualizar, excluir }
