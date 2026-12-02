const roteador = require("express").Router()
const autenticar = require("../middleware/auth.middleware")
const estoque = require("../services/estoque.service")
const tratarErro = require("../utils/tratarErro")

roteador.use(autenticar({ admin: true }))

roteador.get("/", async (requisicao, resposta) => {
	try {
		resposta.json(await estoque.listar())
	} catch (erro) {
		tratarErro(resposta, erro)
	}
})

roteador.post("/", async (requisicao, resposta) => {
	try {
		resposta.status(201).json(await estoque.movimentar(requisicao.body?.idProduto, requisicao.body))
	} catch (erro) {
		tratarErro(resposta, erro)
	}
})

roteador.put("/:id", async (requisicao, resposta) => {
	try {
		resposta.json(await estoque.ajustar(requisicao.params.id, requisicao.body))
	} catch (erro) {
		tratarErro(resposta, erro)
	}
})

module.exports = roteador
