const tratarErro = require("./tratarErro")

module.exports = function responder(consultar, status = 200) {
	return async (requisicao, resposta) => {
		try {
			const resultado = await consultar(requisicao)
			if (status === 204) resposta.status(status).send()
			else resposta.status(status).json(resultado)
		} catch (erro) {
			tratarErro(resposta, erro)
		}
	}
}
