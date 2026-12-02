const servicoAutenticacao = require("../services/auth.service")
const responder = require("../utils/responder")

const login = responder(requisicao => servicoAutenticacao.login(requisicao.body))

module.exports = {
	login
}
