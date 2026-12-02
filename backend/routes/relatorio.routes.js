const roteador = require("express").Router()
const autenticar = require("../middleware/auth.middleware")
const relatorio = require("../services/relatorio.service")
const tratarErro = require("../utils/tratarErro")

roteador.use(autenticar({ admin: true }))

for (const [nome, consultar] of Object.entries(relatorio)) {
	roteador.get("/" + nome, async (requisicao, resposta) => {
		try {
			resposta.json(await consultar())
		} catch (erro) {
			tratarErro(resposta, erro)
		}
	})
}

module.exports = roteador
