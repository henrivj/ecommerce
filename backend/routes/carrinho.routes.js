const express = require("express")
const controleCarrinho = require("../controller/carrinho.controller")
const autenticar = require("../middleware/auth.middleware")

const roteador = express.Router()

roteador.use(autenticar())

roteador.get("/", controleCarrinho.ver)
roteador.delete("/", controleCarrinho.esvaziar)

roteador.post("/itens", controleCarrinho.adicionarItem)
roteador.post("/merge", controleCarrinho.mesclar)
roteador.put("/itens/:id", controleCarrinho.alterarQuantidade)
roteador.delete("/itens/:id", controleCarrinho.removerItem)

module.exports = roteador
