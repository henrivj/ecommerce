const express = require("express")
const controleEntrega = require("../controller/entrega.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.get("/", autenticar({ admin: true }), controleEntrega.listar)
roteador.patch("/:id", autenticar({ admin: true }), controleEntrega.atualizar)

module.exports = roteador
