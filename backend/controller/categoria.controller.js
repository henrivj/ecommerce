const servicoCategoria = require("../services/categoria.service")
const responder = require("../utils/responder")
const tratarErro = require("../utils/tratarErro")

const listar = responder(() => servicoCategoria.listar())

const buscarPorNome = responder(requisicao => servicoCategoria.buscarPorNome(requisicao.query.nome))

async function buscarPorId(requisicao, resposta) {
	try {
		const comProdutos = requisicao.query.produtos === "true"
		const categoria = await servicoCategoria.buscarPorId(requisicao.params.id, { comProdutos })
		resposta.status(200).json(categoria)
	} catch (erro) {
		tratarErro(resposta, erro)
	}
}

const cadastrar = responder(requisicao => servicoCategoria.cadastrar(requisicao.body), 201)

const atualizarCompleto = responder(requisicao => servicoCategoria.atualizar(requisicao.params.id, requisicao.body, { completo: true }))

const atualizarParcial = responder(requisicao => servicoCategoria.atualizar(requisicao.params.id, requisicao.body, { completo: false }))

const excluir = responder(requisicao => servicoCategoria.excluir(requisicao.params.id), 204)

module.exports = {
	listar,
	buscarPorNome,
	buscarPorId,
	cadastrar,
	atualizarCompleto,
	atualizarParcial,
	excluir
}
