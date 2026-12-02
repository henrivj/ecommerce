function paraCentavos(valor) {
	return Math.round(Number(valor) * 100)
}

function paraReais(centavos) {
	return centavos / 100
}

module.exports = {
	paraCentavos,
	paraReais
}
