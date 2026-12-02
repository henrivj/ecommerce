const ErroAplicacao = require("./ErroAplicacao")

function paraData(valor) {
	const texto = String(valor ?? "").trim()
	const dados = new Date(`${texto}T00:00:00`)
	if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || Number.isNaN(dados.getTime())) {
		throw new ErroAplicacao("previsao_entrega precisa ser uma data, ex.: 2026-12-31")
	}
	return texto
}

module.exports = { paraData }

