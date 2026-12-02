const { Favorito, Produto, Categoria } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")

const { idProdutoValido: paraId } = require("../utils/validacoes")

async function listar(idUsuario) {
	const favoritos = await Favorito.findAll({
		where: { idUsuario },
		include: [
			{
				model: Produto,
				as: "produto",
				where: { ativo: true },
				include: [{ model: Categoria, as: "categoria", attributes: ["codCategoria", "nome"] }]
			}
		],
		order: [["codFavorito", "DESC"]]
	})

	return favoritos.map((favorito) => {
		const dados = favorito.toJSON()
		dados.produto.preco = Number(dados.produto.preco)
		return dados
	})
}

async function estaFavoritado(idUsuario, idProduto) {
	const favorito = await Favorito.findOne({
		where: { idUsuario, idProduto: paraId(idProduto) }
	})
	return Boolean(favorito)
}

async function adicionar(idUsuario, idProduto) {
	const id = paraId(idProduto)

	const produto = await Produto.findByPk(id)
	if (!produto || !produto.ativo) {
		throw new ErroAplicacao("Produto não encontrado", 404)
	}

	const jaExiste = await Favorito.findOne({ where: { idUsuario, idProduto: id } })
	if (jaExiste) {
		throw new ErroAplicacao("Esse produto já está nos seus favoritos", 409)
	}

	try {
		return await Favorito.create({ idUsuario, idProduto: id })
	} catch (erro) {
		if (erro.name === "SequelizeUniqueConstraintError") {
			throw new ErroAplicacao("Esse produto já está nos seus favoritos", 409)
		}
		throw erro
	}
}

async function remover(idUsuario, idProduto) {
	const apagados = await Favorito.destroy({
		where: { idUsuario, idProduto: paraId(idProduto) }
	})
	if (apagados === 0) {
		throw new ErroAplicacao("Esse produto não está nos seus favoritos", 404)
	}
}

module.exports = {
	listar,
	estaFavoritado,
	adicionar,
	remover
}
