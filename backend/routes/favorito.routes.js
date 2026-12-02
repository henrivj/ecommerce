const express = require("express")
const controleFavorito = require("../controller/favorito.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.use(autenticar())

roteador.get("/", controleFavorito.listar)
roteador.get("/:idProduto", controleFavorito.verificar)
roteador.post("/", controleFavorito.adicionar)
roteador.delete("/:idProduto", controleFavorito.remover)

module.exports = roteador
