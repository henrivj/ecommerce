const ErroAplicacao = require("./ErroAplicacao")
const { Produto, Estoque } = require("../models/rel")

async function buscarProdutoTravado(idProduto, transacao) {
	const produto = await Produto.findByPk(idProduto, { transaction: transacao, lock: transacao.LOCK.UPDATE })
	if (!produto) throw new ErroAplicacao("Produto não encontrado", 404)
	return produto
}

function registrarMovimentacao(produto, variacao, motivo, transacao) {
	return Estoque.create({
		idProduto: produto.codProduto, variacao, saldo: produto.estoque, motivo
	}, { transaction: transacao })
}

async function moverEstoque(produto, variacao, motivo, transacao) {
	const saldo = produto.estoque + variacao
	if (saldo < 0) throw new ErroAplicacao("Estoque insuficiente para a saída", 409)
	if (saldo > 2147483647) throw new ErroAplicacao("Saldo acima do limite permitido")

	await produto.update({ estoque: saldo }, { transaction: transacao })
	return registrarMovimentacao(produto, variacao, motivo, transacao)
}

module.exports = { buscarProdutoTravado, registrarMovimentacao, moverEstoque }
