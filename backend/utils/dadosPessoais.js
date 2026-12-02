const {
	createCipheriv,
	createDecipheriv,
	createHmac,
	hkdfSync,
	randomBytes
} = require("node:crypto")
const { DataTypes } = require("sequelize")

const ALGORITMO = "aes-256-gcm"
const PREFIXO = "v1:"
const TAMANHO_IV = 12
const FIM_TAG = TAMANHO_IV + 16
const camposEndereco = [
	"cep",
	"logradouro",
	"numero",
	"complemento",
	"bairro",
	"cidade",
	"estado"
]
const camposUsuario = ["email", "cpf"]

function temCifra(valor) {
	return valor.startsWith(PREFIXO)
}

function chave(finalidade) {
	const segredo = process.env.CHAVE_DADOS_PESSOAIS || ""

	if (!/^[0-9a-f]{64}$/i.test(segredo)) {
		throw new Error(
			"CHAVE_DADOS_PESSOAIS precisa ter 64 caracteres hexadecimais"
		)
	}
	return hkdfSync("sha256", Buffer.from(segredo, "hex"), "", finalidade, 32)
}

function cifrar(valor, contexto) {
	const iv = randomBytes(TAMANHO_IV)
	const cifra = createCipheriv(ALGORITMO, chave("cifra"), iv)
	cifra.setAAD(Buffer.from(contexto))
	const dados = Buffer.concat([
		cifra.update(String(valor), "utf8"),
		cifra.final()
	])
	return (
		PREFIXO + Buffer.concat([iv, cifra.getAuthTag(), dados]).toString("base64")
	)
}

function decifrar(valor, contexto) {
	if (!temCifra(valor)) throw new Error("Execute a migração dos dados pessoais")
	const dados = Buffer.from(valor.slice(PREFIXO.length), "base64")
	const cifra = createDecipheriv(
		ALGORITMO,
		chave("cifra"),
		dados.subarray(0, TAMANHO_IV)
	)
	cifra.setAAD(Buffer.from(contexto))
	cifra.setAuthTag(dados.subarray(TAMANHO_IV, FIM_TAG))
	return Buffer.concat([
		cifra.update(dados.subarray(FIM_TAG)),
		cifra.final()
	]).toString("utf8")
}

function indicePessoal(campo, valor) {
	return createHmac("sha256", chave("indice"))
		.update(campo + ":" + valor)
		.digest("hex")
}

function campoPessoal(tabela, campo, allowNull = false, indexado = false) {
	const contexto = tabela + "." + campo
	return {
		type: DataTypes.TEXT,
		allowNull,
		get() {
			const valor = this.getDataValue(campo)
			return valor == null ? valor : decifrar(valor, contexto)
		},
		set(valor) {
			this.setDataValue(campo, valor == null ? valor : cifrar(valor, contexto))
			if (indexado)
				this.setDataValue(campo + "Indice", indicePessoal(campo, valor))
		}
	}
}

function enderecoCifrado(tabela) {
	return Object.fromEntries(
		camposEndereco.map((campo) => [
			campo,
			campoPessoal(tabela, campo, campo === "complemento")
		])
	)
}

module.exports = {
	chave,
	cifrar,
	decifrar,
	temCifra,
	indicePessoal,
	campoPessoal,
	enderecoCifrado,
	camposUsuario,
	camposEndereco
}
