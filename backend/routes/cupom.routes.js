const express = require("express")
const controleCupom = require("../controller/cupom.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.post("/validar", autenticar(), controleCupom.validar)

roteador.get("/", autenticar({ admin: true }), controleCupom.listar)
roteador.get("/:id", autenticar({ admin: true }), controleCupom.buscarPorId)
roteador.post("/", autenticar({ admin: true }), controleCupom.cadastrar)
roteador.put("/:id", autenticar({ admin: true }), controleCupom.atualizar)
roteador.delete("/:id", autenticar({ admin: true }), controleCupom.excluir)

module.exports = roteador
