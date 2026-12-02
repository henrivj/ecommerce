const servicoEntrega = require("../services/entrega.service")
const responder = require("../utils/responder")

const listar = responder(requisicao => servicoEntrega.listar(requisicao.query))

const atualizar = responder(requisicao => servicoEntrega.atualizar(requisicao.params.id, requisicao.body))

module.exports = { listar, atualizar }
