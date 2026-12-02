const servicoFavorito = require("../services/favorito.service")
const responder = require("../utils/responder")
const tratarErro = require("../utils/tratarErro")

const listar = responder(requisicao => servicoFavorito.listar(requisicao.bearer))

async function verificar(requisicao, resposta) {
	try {
		const favoritado = await servicoFavorito.estaFavoritado(requisicao.bearer, requisicao.params.idProduto)
		resposta.status(200).json({ favoritado })
	} catch (erro) {
		tratarErro(resposta, erro)
	}
}

const adicionar = responder(requisicao => servicoFavorito.adicionar(requisicao.bearer, requisicao.body.idProduto), 201)

const remover = responder(requisicao => servicoFavorito.remover(requisicao.bearer, requisicao.params.idProduto), 204)

module.exports = {
	listar,
	verificar,
	adicionar,
	remover
}
