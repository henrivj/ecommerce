const ErroAplicacao = require("./ErroAplicacao")

const ESTADOS = [
	"AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
	"PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"
]

function texto(valor, campo, maximo, { obrigatorio = true } = {}) {
	const limpo = valor === undefined || valor === null ? "" : String(valor).trim()
	if (!limpo) {
		if (obrigatorio) throw new ErroAplicacao(`Informe ${campo}`)
		return null
	}
	if (limpo.length > maximo) {
		throw new ErroAplicacao(`${campo[0].toUpperCase() + campo.slice(1)} pode ter no máximo ${maximo} caracteres`)
	}
	return limpo
}

function validarCep(cep) {
	const numeros = String(cep ?? "").replace(/\D/g, "")
	if (numeros.length !== 8) throw new ErroAplicacao("CEP inválido")
	return numeros
}

function validarEstado(estado) {
	const sigla = String(estado ?? "").trim().toUpperCase()
	if (!ESTADOS.includes(sigla)) throw new ErroAplicacao("Estado inválido (use a sigla, ex.: SP)")
	return sigla
}

function lerCampos(corpo = {}, { parcial = false } = {}) {
	const campos = {}
	const veio = (nome) => !parcial || corpo[nome] !== undefined

	if (veio("apelido")) campos.apelido = texto(corpo.apelido, "o apelido", 50, { obrigatorio: false })
	if (veio("cep")) campos.cep = validarCep(corpo.cep)
	if (veio("logradouro")) campos.logradouro = texto(corpo.logradouro, "a rua", 150)
	if (veio("numero")) campos.numero = texto(corpo.numero, "o número", 20)
	if (veio("complemento")) campos.complemento = texto(corpo.complemento, "o complemento", 100, { obrigatorio: false })
	if (veio("bairro")) campos.bairro = texto(corpo.bairro, "o bairro", 100)
	if (veio("cidade")) campos.cidade = texto(corpo.cidade, "a cidade", 100)
	if (veio("estado")) campos.estado = validarEstado(corpo.estado)

	return campos
}

module.exports = { ESTADOS, texto, validarCep, validarEstado, lerCampos }

