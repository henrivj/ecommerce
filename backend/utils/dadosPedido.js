const { Produto, ItemPedido, Entrega } = require("../models/rel")
const { paraCentavos, paraReais } = require("./dinheiro")

const PRAZO_ENTREGA_DIAS = 7

const RELACAO_ENTREGA = { model: Entrega, as: "entrega" }

const RELACAO_ITENS = {
	model: ItemPedido,
	as: "itens",
	include: [{ model: Produto, as: "produto", attributes: ["codProduto", "nome", "imagem_principal"] }]
}

function formatar(pedido) {
	const dados = pedido.toJSON ? pedido.toJSON() : pedido
	const total = paraCentavos(dados.valor_total)
	const desconto = paraCentavos(dados.desconto)

	return {
		...dados,
		valor_total: paraReais(total),
		desconto: paraReais(desconto),
		subtotal: paraReais(total + desconto),
		itens: (dados.itens || []).map((item) => ({
			...item,
			nome: item.produto ? item.produto.nome : null,
			preco_unitario: Number(item.preco_unitario),
			subtotal: paraReais(paraCentavos(item.preco_unitario) * item.quantidade)
		}))
	}
}

function dataPrevista() {
	const dados = new Date()
	dados.setDate(dados.getDate() + PRAZO_ENTREGA_DIAS)
	const dois = (n) => String(n).padStart(2, "0")
	return `${dados.getFullYear()}-${dois(dados.getMonth() + 1)}-${dois(dados.getDate())}`
}

module.exports = { RELACAO_ENTREGA, RELACAO_ITENS, formatar, dataPrevista }

