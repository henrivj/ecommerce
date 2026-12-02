const express = require("express")
const controleEndereco = require("../controller/endereco.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.use(autenticar())

roteador.get("/", controleEndereco.listar)
roteador.get("/:id", controleEndereco.buscarPorId)
roteador.post("/", controleEndereco.cadastrar)
roteador.put("/:id", controleEndereco.atualizar)
roteador.patch("/:id/principal", controleEndereco.definirPrincipal)
roteador.delete("/:id", controleEndereco.excluir)

module.exports = roteador
