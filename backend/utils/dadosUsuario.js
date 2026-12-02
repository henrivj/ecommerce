const { lerCampos: lerCamposEndereco } = require("./dadosEndereco")
const ErroAplicacao = require("./ErroAplicacao")

const SEM_SENHA = { exclude: ["senha", "cpfIndice", "emailIndice"] }

function semSenha(usuario) {
	const dados = usuario.toJSON()
	delete dados.senha
	delete dados.cpfIndice
	delete dados.emailIndice
	return dados
}

function normalizarEmail(email) {
	return String(email || "").trim().toLowerCase()
}

function validarSenha(senha) {
	if (!senha || String(senha).length < 6) {
		throw new ErroAplicacao("A senha precisa ter pelo menos 6 caracteres")
	}
}

function lerEndereco(endereco, { parcial = false } = {}) {
	if (!endereco || typeof endereco !== "object" || Array.isArray(endereco)) {
		throw new ErroAplicacao("Informe o endereço (cep, logradouro, numero, bairro, cidade e estado)")
	}
	return lerCamposEndereco(endereco, { parcial })
}

module.exports = { SEM_SENHA, semSenha, normalizarEmail, validarSenha, lerEndereco }

