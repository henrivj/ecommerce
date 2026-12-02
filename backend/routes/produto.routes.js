const express = require("express")
const controleProduto = require("../controller/produto.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.get("/", autenticar({ opcional: true }), controleProduto.listar)
roteador.get("/buscar", autenticar({ opcional: true }), controleProduto.buscar)
roteador.get("/mais-vistos", controleProduto.maisVistos)
roteador.get("/:id", autenticar({ opcional: true }), controleProduto.buscarPorId)

roteador.post("/", autenticar({ admin: true }), controleProduto.cadastrar)
roteador.put("/:id", autenticar({ admin: true }), controleProduto.atualizarCompleto)
roteador.patch("/:id", autenticar({ admin: true }), controleProduto.atualizarParcial)
roteador.delete("/:id", autenticar({ admin: true }), controleProduto.excluir)

roteador.post("/:id/imagens", autenticar({ admin: true }), controleProduto.adicionarImagem)
roteador.delete("/imagens/:idImagem", autenticar({ admin: true }), controleProduto.removerImagem)

module.exports = roteador
