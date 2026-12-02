const express = require("express")
const controleUsuario = require("../controller/usuario.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.post("/", controleUsuario.cadastrar)

roteador.get("/perfil", autenticar(), controleUsuario.perfil)

roteador.get("/buscar", autenticar({ admin: true }), controleUsuario.buscarPorNome)
roteador.get("/", autenticar({ admin: true }), controleUsuario.listar)
roteador.get("/:id", autenticar({ admin: true }), controleUsuario.buscarPorId)
roteador.patch("/:id/tipo", autenticar({ admin: true }), controleUsuario.alterarTipo)

roteador.put("/:id", autenticar({ proprio: true }), controleUsuario.atualizarCompleto)
roteador.patch("/:id", autenticar({ proprio: true }), controleUsuario.atualizarParcial)
roteador.delete("/:id", autenticar({ proprio: true }), controleUsuario.excluir)

module.exports = roteador
