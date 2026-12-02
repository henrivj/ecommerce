const { Categoria, Genero } = require("../models/rel")
const ErroAplicacao = require("./ErroAplicacao")

const RELACAO_CATEGORIA = { model: Categoria, as: "categoria", attributes: ["codCategoria", "nome"] }

const RELACAO_GENERO = { model: Genero, as: "genero", attributes: ["codGenero", "nome"] }

const ORDENACOES = {
	recentes: [["codProduto", "DESC"]],
	preco_asc: [["preco", "ASC"]],
	preco_desc: [["preco", "DESC"]],
	nome_asc: [["nome", "ASC"]],
	nome_desc: [["nome", "DESC"]],
	mais_vistos: [["visualizacoes", "DESC"]]
}

function formatar(produto) {
	const dados = produto.toJSON ? produto.toJSON() : produto
	return { ...dados, preco: Number(dados.preco) }
}

function paraNumero(valor, campo) {
	const numero = Number(valor)
	if (valor === "" || valor === null || !Number.isFinite(numero)) {
		throw new ErroAplicacao(`${campo} precisa ser um número`)
	}
	return numero
}

function paraBooleano(valor, campo) {
	if (valor === true || valor === "true") return true
	if (valor === false || valor === "false") return false
	throw new ErroAplicacao(`${campo} precisa ser true ou false`)
}

function texto(valor) {
	return String(valor ?? "").trim()
}

function paraListaDeIds(valor, campo) {
	return String(valor).split(",").map((v) => paraNumero(v.trim(), campo))
}

async function garantirGenero(idGenero) {
	const id = paraNumero(idGenero, "idGenero")
	const genero = await Genero.findByPk(id)
	if (!genero) {
		throw new ErroAplicacao("Gênero não encontrado", 404)
	}
	return id
}

async function garantirCategoria(idCategoria) {
	const id = paraNumero(idCategoria, "idCategoria")
	const categoria = await Categoria.findByPk(id)
	if (!categoria) {
		throw new ErroAplicacao("Categoria não encontrada", 404)
	}
	return id
}

async function montarDados(corpo, obrigatorio) {
	const dados = {}
	const exigir = (campo) => {
		if (obrigatorio && (corpo[campo] === undefined || texto(corpo[campo]) === "")) {
			throw new ErroAplicacao(`O campo ${campo} é obrigatório`)
		}
		return corpo[campo] !== undefined
	}

	if (exigir("nome")) {
		dados.nome = texto(corpo.nome)
		if (!dados.nome) throw new ErroAplicacao("O nome não pode ficar vazio")
		if (dados.nome.length > 150) throw new ErroAplicacao("O nome pode ter no máximo 150 caracteres")
	}

	if (exigir("descricao")) {
		dados.descricao = texto(corpo.descricao)
		if (!dados.descricao) throw new ErroAplicacao("A descrição não pode ficar vazia")
	}

	if (exigir("preco")) {
		dados.preco = paraNumero(corpo.preco, "preco")
		if (dados.preco <= 0) throw new ErroAplicacao("O preço precisa ser maior que zero")
		if (dados.preco > 99999999.99) throw new ErroAplicacao("Preço acima do limite")
	}

	if (exigir("estoque")) {
		dados.estoque = paraNumero(corpo.estoque, "estoque")
		if (!Number.isInteger(dados.estoque) || dados.estoque < 0 || dados.estoque > 2147483647) {
			throw new ErroAplicacao("O estoque precisa ser um número inteiro, zero ou maior")
		}
	}

	if (exigir("idCategoria")) {
		dados.idCategoria = await garantirCategoria(corpo.idCategoria)
	}

	if (corpo.idGenero !== undefined) {
		dados.idGenero = corpo.idGenero === null || corpo.idGenero === "" ? null : await garantirGenero(corpo.idGenero)
	}

	if (exigir("imagem_principal")) {
		dados.imagem_principal = texto(corpo.imagem_principal)
		if (!dados.imagem_principal) throw new ErroAplicacao("A imagem principal não pode ficar vazia")
		if (dados.imagem_principal.length > 255) throw new ErroAplicacao("O link da imagem pode ter no máximo 255 caracteres")
	}

	if (corpo.promocao !== undefined) dados.promocao = paraBooleano(corpo.promocao, "promocao")
	if (corpo.ativo !== undefined) dados.ativo = paraBooleano(corpo.ativo, "ativo")

	return dados
}

module.exports = { RELACAO_CATEGORIA, RELACAO_GENERO, ORDENACOES, formatar, paraNumero, paraBooleano, texto, paraListaDeIds, montarDados }

