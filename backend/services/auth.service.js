const { indicePessoal } = require("../utils/dadosPessoais")
const { Usuario } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const { compararSenha, gerarToken: assinarToken } = require("../utils/criptografia")

const EXPIRA_EM = process.env.JWT_EXPIRES_IN || "1d"

function gerarToken(usuario) {
	return assinarToken({ id: usuario.codUsuario }, EXPIRA_EM)
}

async function login({ email, senha }) {
	if (!email || !senha) {
		throw new ErroAplicacao("Informe e-mail e senha")
	}

	const usuario = await Usuario.findOne({
		where: { emailIndice: indicePessoal("email", String(email).trim().toLowerCase()) }
	})

	const senhaOk = usuario && (await compararSenha(senha, usuario.senha))
	if (!senhaOk) {
		throw new ErroAplicacao("E-mail ou senha inválidos", 401)
	}

	return {
		token: gerarToken(usuario),
		usuario: {
			codUsuario: usuario.codUsuario,
			nome: usuario.nome,
			email: usuario.email,
			tipo: usuario.tipo
		}
	}
}

module.exports = {
	login,
	gerarToken
}
