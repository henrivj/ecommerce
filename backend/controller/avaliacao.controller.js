const servicoAvaliacao = require("../services/avaliacao.service")
const responder = require("../utils/responder")
const tratarErro = require("../utils/tratarErro")

const listarDoProduto = responder(requisicao => servicoAvaliacao.listarDoProduto(requisicao.params.idProduto))

async function avaliar(requisicao, resposta) {
	try {
		const { avaliacao, criada } = await servicoAvaliacao.avaliar(requisicao.bearer, requisicao.body)
		resposta.status(criada ? 201 : 200).json(avaliacao)
	} catch (erro) {
		tratarErro(resposta, erro)
	}
}

const remover = responder(requisicao => servicoAvaliacao.remover(requisicao.bearer, requisicao.params.idProduto), 204)

module.exports = { listarDoProduto, avaliar, remover }
