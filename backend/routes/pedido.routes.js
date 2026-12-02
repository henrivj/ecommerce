const express = require("express")
const controlePedido = require("../controller/pedido.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.use(autenticar())

roteador.post("/", controlePedido.finalizar)
roteador.get("/meus-pedidos", controlePedido.meusPedidos)
roteador.patch("/:id/cancelar", controlePedido.cancelar)

roteador.get("/", autenticar({ admin: true }), controlePedido.listarTodos)
roteador.patch("/:id/status", autenticar({ admin: true }), controlePedido.atualizarStatus)

roteador.get("/:id", controlePedido.buscarPorId)

module.exports = roteador
