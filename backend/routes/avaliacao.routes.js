const express = require("express")
const controleAvaliacao = require("../controller/avaliacao.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.get("/produto/:idProduto", controleAvaliacao.listarDoProduto)

roteador.post("/", autenticar(), controleAvaliacao.avaliar)
roteador.delete("/:idProduto", autenticar(), controleAvaliacao.remover)

module.exports = roteador
