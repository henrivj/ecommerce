const ErroAplicacao = require("./ErroAplicacao")

function formatar(cupom) {
	const dados = cupom.toJSON ? cupom.toJSON() : cupom
	return { ...dados, desconto: Number(dados.desconto) }
}

function normalizarCodigo(codigo) {
	const texto = String(codigo ?? "").trim().toUpperCase()
	if (!/^[A-Z0-9_-]{3,50}$/.test(texto)) {
		throw new ErroAplicacao("O código precisa ter de 3 a 50 caracteres, só letras, números, - ou _")
	}
	return texto
}

function paraData(valor) {
	const texto = String(valor ?? "").trim()
	const dados = /^\d{4}-\d{2}-\d{2}$/.test(texto) ? new Date(`${texto}T23:59:59`) : new Date(texto)
	if (!texto || Number.isNaN(dados.getTime())) {
		throw new ErroAplicacao("validade precisa ser uma data, ex.: 2026-12-31")
	}
	return dados
}

function paraPercentual(valor) {
	const numero = Number(valor)
	if (valor === "" || valor === null || Number.isNaN(numero) || numero <= 0 || numero > 100) {
		throw new ErroAplicacao("O desconto precisa ser um percentual entre 0,01 e 100")
	}
	return Math.round(numero * 100) / 100
}

function paraUsos(valor) {
	const numero = Number(valor)
	if (!Number.isInteger(numero) || numero < 0) {
		throw new ErroAplicacao("usos precisa ser um número inteiro, zero ou maior")
	}
	return numero
}

function paraBooleano(valor) {
	if (valor === true || valor === "true") return true
	if (valor === false || valor === "false") return false
	throw new ErroAplicacao("ativo precisa ser true ou false")
}

function calcularDescontoCentavos(subtotalCentavos, percentual) {
	return Math.min(subtotalCentavos, Math.round((subtotalCentavos * Number(percentual)) / 100))
}

module.exports = { formatar, normalizarCodigo, paraData, paraPercentual, paraUsos, paraBooleano, calcularDescontoCentavos }

