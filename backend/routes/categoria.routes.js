const express = require("express")
const controleCategoria = require("../controller/categoria.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.get("/", controleCategoria.listar)
roteador.get("/buscar", controleCategoria.buscarPorNome)
roteador.get("/:id", controleCategoria.buscarPorId)

roteador.post("/", autenticar({ admin: true }), controleCategoria.cadastrar)
roteador.put("/:id", autenticar({ admin: true }), controleCategoria.atualizarCompleto)
roteador.patch("/:id", autenticar({ admin: true }), controleCategoria.atualizarParcial)
roteador.delete("/:id", autenticar({ admin: true }), controleCategoria.excluir)

module.exports = roteador
