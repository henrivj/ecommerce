const ErroAplicacao = require("./ErroAplicacao")

function normalizarItens(itens) {
	if (!Array.isArray(itens) || itens.length === 0) {
		throw new ErroAplicacao("Seu carrinho está vazio")
	}
	if (itens.length > 100) {
		throw new ErroAplicacao("Itens demais no pedido")
	}

	const somados = new Map()
	for (const item of itens) {
		const idProduto = Number(item?.idProduto)
		const quantidade = Number(item?.quantidade)
		if (!Number.isInteger(idProduto) || idProduto <= 0) {
			throw new ErroAplicacao("idProduto inválido em um dos itens")
		}
		if (!Number.isInteger(quantidade) || quantidade <= 0) {
			throw new ErroAplicacao("A quantidade de cada item precisa ser um número inteiro maior que zero")
		}
		somados.set(idProduto, (somados.get(idProduto) || 0) + quantidade)
	}

	return [...somados].map(([idProduto, quantidade]) => ({ idProduto, quantidade }))
}

module.exports = { normalizarItens }
