const ErroAplicacao = require("./ErroAplicacao")

function tratarErro(resposta, erro) {
	if (erro instanceof ErroAplicacao) {
		return resposta.status(erro.status).json({ message: erro.message })
	}

	console.error(erro)
	return resposta.status(500).json({ message: "Erro interno no servidor" })
}

module.exports = tratarErro
