const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")

const CUSTO_BCRYPT = 10

async function resumirSenha(senha) {
	return bcrypt.hash(String(senha), CUSTO_BCRYPT)
}

async function compararSenha(senha, armazenado) {
	try {
		return await bcrypt.compare(String(senha), String(armazenado))
	} catch {
		return false
	}
}

function segredo() {
	if (!process.env.TOKEN_SECRET) {
		throw new Error("TOKEN_SECRET não está definido no .env")
	}
	return process.env.TOKEN_SECRET
}

function gerarToken(conteudo, expiraEm = process.env.JWT_EXPIRES_IN || "1d") {
	return jwt.sign(conteudo, segredo(), { algorithm: "HS256", expiresIn: expiraEm })
}

function verificarToken(token) {
	return jwt.verify(String(token), segredo(), { algorithms: ["HS256"] })
}

module.exports = { resumirSenha, compararSenha, gerarToken, verificarToken }
