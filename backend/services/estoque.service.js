const conexao = require("../db/conn")
const { Estoque } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const { buscarProdutoTravado, moverEstoque } = require("../utils/estoque")

function listar() {
	return Estoque.findAll({ order: [["codEstoque", "DESC"]] })
}

function movimentar(idProduto, { tipo, quantidade } = {}) {
	const id = Number(idProduto)
	const unidades = Number(quantidade)
	if (!Number.isInteger(id) || id <= 0) throw new ErroAplicacao("Informe o código do produto")
	if (!Number.isInteger(unidades) || unidades <= 0 || unidades > 2147483647) {
		throw new ErroAplicacao("Informe uma quantidade inteira positiva dentro do limite")
	}
	if (!["ENTRADA", "SAIDA"].includes(tipo)) throw new ErroAplicacao("Informe o tipo ENTRADA ou SAIDA")

	return conexao.transaction(async (transacao) => {
		const produto = await buscarProdutoTravado(id, transacao)
		return moverEstoque(produto, tipo === "ENTRADA" ? unidades : -unidades, tipo, transacao)
	})
}

function ajustar(idProduto, { saldo } = {}) {
	if (typeof saldo !== "number" || !Number.isInteger(saldo) || saldo < 0 || saldo > 2147483647) {
		throw new ErroAplicacao("Informe um saldo inteiro entre zero e 2147483647")
	}

	return conexao.transaction(async (transacao) => {
		const produto = await buscarProdutoTravado(idProduto, transacao)
		return moverEstoque(produto, saldo - produto.estoque, "AJUSTE", transacao)
	})
}

module.exports = { listar, movimentar, ajustar }
