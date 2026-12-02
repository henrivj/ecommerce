const { Produto, Categoria } = require("../models/rel")
const { listarTodos } = require("./pedido.service")
const { paraCentavos, paraReais } = require("../utils/dinheiro")

async function estoque() {
	return Produto.findAll({
		attributes: ["codProduto", "nome", "estoque", "ativo"],
		include: [{ model: Categoria, as: "categoria", attributes: ["nome"] }],
		order: [["nome", "ASC"]]
	})
}

async function vendas() {
	const [pedidos, produtos] = await Promise.all([listarTodos(), estoque()])
	const categoriasPorProduto = new Map(produtos.map((produto) => [produto.codProduto, produto.categoria?.nome]))
	const porCategoria = new Map()
	const porMes = new Map()

	for (const pedido of pedidos) {
		if (pedido.status === "CANCELADO") continue

		const mes = new Date(pedido.createdAt).toISOString().slice(0, 7)
		porMes.set(mes, (porMes.get(mes) || 0) + paraCentavos(pedido.valor_total))

		for (const item of pedido.itens) {
			const categoria = categoriasPorProduto.get(item.idProduto) || "Sem categoria"
			porCategoria.set(categoria, (porCategoria.get(categoria) || 0) + paraCentavos(item.subtotal))
		}
	}

	return {
		porCategoria: [...porCategoria].map(([categoria, centavos]) => ({ categoria, total: paraReais(centavos) })),
		porMes: [...porMes].sort(([primeiro], [segundo]) => primeiro.localeCompare(segundo))
			.map(([mes, centavos]) => ({ mes, total: paraReais(centavos) }))
	}
}

module.exports = { vendas, estoque }
