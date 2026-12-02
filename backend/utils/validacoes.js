const ErroAplicacao = require("./ErroAplicacao")

function idProdutoValido(valor) {
	const id = Number(valor)
	if (!Number.isInteger(id) || id <= 0) throw new ErroAplicacao("idProduto inválido")
	return id
}

module.exports = { idProdutoValido }
