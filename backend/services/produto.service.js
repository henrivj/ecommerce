const { RELACAO_CATEGORIA, RELACAO_GENERO, ORDENACOES, formatar, paraNumero, paraBooleano, texto, paraListaDeIds, montarDados } = require("../utils/dadosProduto")
const { buscarProdutoTravado, registrarMovimentacao } = require("../utils/estoque")
const { Op } = require("sequelize")
const conexao = require("../db/conn")
const { Produto, ImagemProduto, ItemPedido, Avaliacao, Favorito } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")

async function listar(filtros = {}, ehAdmin = false, { somenteNome = false } = {}) {
	const condicoes = {}

	if (!(ehAdmin && filtros.inativos === "true")) {
		condicoes.ativo = true
	}

	if (filtros.categoria !== undefined) {
		condicoes.idCategoria = paraListaDeIds(filtros.categoria, "categoria")
	}

	if (filtros.genero !== undefined) {
		condicoes.idGenero = paraListaDeIds(filtros.genero, "genero")
	}

	const busca = texto(filtros.busca)
	if (busca) {
		if (busca.length > 100) throw new ErroAplicacao("A busca pode ter no máximo 100 caracteres")

		const termo = `%${busca.replace(/[\\%_]/g, "\\$&")}%`
		condicoes[Op.or] = somenteNome
			? [{ nome: { [Op.like]: termo } }]
			: [{ nome: { [Op.like]: termo } }, { descricao: { [Op.like]: termo } }]
	}

	if (filtros.precoMin !== undefined || filtros.precoMax !== undefined) {
		condicoes.preco = {}
		const minimo = filtros.precoMin !== undefined ? paraNumero(filtros.precoMin, "precoMin") : null
		const maximo = filtros.precoMax !== undefined ? paraNumero(filtros.precoMax, "precoMax") : null
		if ((minimo !== null && minimo < 0) || (maximo !== null && maximo < 0)) {
			throw new ErroAplicacao("O preço não pode ser negativo")
		}
		if (minimo !== null && maximo !== null && minimo > maximo) {
			throw new ErroAplicacao("O preço mínimo não pode ser maior que o máximo")
		}
		if (minimo !== null) condicoes.preco[Op.gte] = minimo
		if (maximo !== null) condicoes.preco[Op.lte] = maximo
	}

	if (filtros.promocao !== undefined) {
		condicoes.promocao = paraBooleano(filtros.promocao, "promocao")
	}

	if (filtros.emEstoque !== undefined && paraBooleano(filtros.emEstoque, "emEstoque")) {
		condicoes.estoque = { [Op.gt]: 0 }
	}

	const ordenar = filtros.ordenar || "recentes"
	if (!ORDENACOES[ordenar]) {
		throw new ErroAplicacao(`Ordenação inválida. Use: ${Object.keys(ORDENACOES).join(", ")}`)
	}

	let limiteConsulta
	if (filtros.limite !== undefined) {
		limiteConsulta = paraNumero(filtros.limite, "limite")
		if (!Number.isInteger(limiteConsulta) || limiteConsulta < 1 || limiteConsulta > 50) {
			throw new ErroAplicacao("O limite precisa ser um número inteiro de 1 a 50")
		}
	}

	const produtos = await Produto.findAll({
		where: condicoes,
		include: [RELACAO_CATEGORIA, RELACAO_GENERO],
		order: ORDENACOES[ordenar],
		limit: limiteConsulta
	})

	return produtos.map(formatar)
}

async function buscar({ nome, ...filtros } = {}, ehAdmin = false) {
	if (nome === undefined && filtros.categoria === undefined) {
		throw new ErroAplicacao("Informe nome e/ou categoria para buscar")
	}
	return listar({ ...filtros, busca: nome }, ehAdmin, { somenteNome: true })
}

async function maisVistos(limite = 8) {
	const quantidade = Math.min(Math.max(parseInt(limite, 10) || 8, 1), 50)

	const produtos = await Produto.findAll({
		where: { ativo: true },
		include: [RELACAO_CATEGORIA, RELACAO_GENERO],
		order: [["visualizacoes", "DESC"]],
		limit: quantidade
	})

	return produtos.map(formatar)
}

async function buscarPorId(id, ehAdmin = false) {
	const produto = await Produto.findByPk(id, {
		include: [RELACAO_CATEGORIA, RELACAO_GENERO, { model: ImagemProduto, as: "imagens" }],
		order: [[{ model: ImagemProduto, as: "imagens" }, "codImagemProduto", "ASC"]]
	})

	if (!produto || (!produto.ativo && !ehAdmin)) {
		throw new ErroAplicacao("Produto não encontrado", 404)
	}

	if (!ehAdmin) {
		await produto.increment("visualizacoes")
		produto.visualizacoes += 1
	}

	return formatar(produto)
}

async function cadastrar(corpo) {
	const dados = await montarDados(corpo, true)
	return conexao.transaction(async (transacao) => {
		const produto = await Produto.create(dados, { transaction: transacao })
		await registrarMovimentacao(produto, produto.estoque, "CADASTRO", transacao)
		return formatar(produto)
	})
}

async function atualizar(id, corpo = {}, { completo = false } = {}) {
	const dados = await montarDados(corpo, completo)
	if (completo) {
		if (corpo.idGenero === undefined) dados.idGenero = null
		if (corpo.promocao === undefined) dados.promocao = false
		if (corpo.ativo === undefined) dados.ativo = true
	}
	if (Object.keys(dados).length === 0) {
		throw new ErroAplicacao("Envie pelo menos um campo para atualizar")
	}

	return conexao.transaction(async (transacao) => {
		const produto = await buscarProdutoTravado(id, transacao)
		const saldoAnterior = produto.estoque
		await produto.update(dados, { transaction: transacao })
		if (produto.estoque !== saldoAnterior) {
			await registrarMovimentacao(produto, produto.estoque - saldoAnterior, "AJUSTE", transacao)
		}
		return formatar(produto)
	})
}

function excluir(id) {
	return conexao.transaction(async (transacao) => {
		const produto = await buscarProdutoTravado(id, transacao)
		const condicoes = { idProduto: produto.codProduto }
		const vendas = await ItemPedido.count({ where: condicoes, transaction: transacao })
		if (vendas > 0) {
			await produto.update({ ativo: false }, { transaction: transacao })
			return { desativado: true }
		}

		await ImagemProduto.destroy({ where: condicoes, transaction: transacao })
		await Avaliacao.destroy({ where: condicoes, transaction: transacao })
		await Favorito.destroy({ where: condicoes, transaction: transacao })
		await produto.destroy({ transaction: transacao })
		return { desativado: false }
	})
}

async function adicionarImagem(idProduto, { url_imagem }) {
	const produto = await Produto.findByPk(idProduto)
	if (!produto) {
		throw new ErroAplicacao("Produto não encontrado", 404)
	}

	const url = texto(url_imagem)
	if (!url) throw new ErroAplicacao("Informe o url_imagem")
	if (url.length > 255) throw new ErroAplicacao("O link da imagem pode ter no máximo 255 caracteres")

	return ImagemProduto.create({ idProduto: produto.codProduto, url_imagem: url })
}

async function removerImagem(idImagem) {
	const imagem = await ImagemProduto.findByPk(idImagem)
	if (!imagem) {
		throw new ErroAplicacao("Imagem não encontrada", 404)
	}
	await imagem.destroy()
}

module.exports = {
	listar,
	buscar,
	maisVistos,
	buscarPorId,
	cadastrar,
	atualizar,
	excluir,
	adicionarImagem,
	removerImagem
}
