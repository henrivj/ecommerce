const express = require("express")
const controleGenero = require("../controller/genero.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.get("/", controleGenero.listar)
roteador.get("/:id", controleGenero.buscarPorId)

roteador.post("/", autenticar({ admin: true }), controleGenero.cadastrar)
roteador.put("/:id", autenticar({ admin: true }), controleGenero.atualizar)
roteador.delete("/:id", autenticar({ admin: true }), controleGenero.excluir)

module.exports = roteador
