const servicoProduto = require("../services/produto.service")
const responder = require("../utils/responder")
const tratarErro = require("../utils/tratarErro")
const ehAdminDoBanco = require("../utils/ehAdmin")

const ehAdmin = (requisicao) => ehAdminDoBanco(requisicao.bearer)

const listar = responder(async requisicao => servicoProduto.listar(requisicao.query, await ehAdmin(requisicao)))

const buscar = responder(async requisicao => servicoProduto.buscar(requisicao.query, await ehAdmin(requisicao)))

const maisVistos = responder(requisicao => servicoProduto.maisVistos(requisicao.query.limite))

const buscarPorId = responder(async requisicao => servicoProduto.buscarPorId(requisicao.params.id, await ehAdmin(requisicao)))

const cadastrar = responder(requisicao => servicoProduto.cadastrar(requisicao.body), 201)

const atualizarCompleto = responder(requisicao => servicoProduto.atualizar(requisicao.params.id, requisicao.body, { completo: true }))

const atualizarParcial = responder(requisicao => servicoProduto.atualizar(requisicao.params.id, requisicao.body, { completo: false }))

async function excluir(requisicao, resposta) {
	try {
		const { desativado } = await servicoProduto.excluir(requisicao.params.id)
		if (desativado) {
			return resposta.status(200).json({
				message: "O produto já foi vendido, então foi desativado em vez de excluído"
			})
		}
		resposta.status(204).send()
	} catch (erro) {
		tratarErro(resposta, erro)
	}
}

const adicionarImagem = responder(requisicao => servicoProduto.adicionarImagem(requisicao.params.id, requisicao.body), 201)

const removerImagem = responder(requisicao => servicoProduto.removerImagem(requisicao.params.idImagem), 204)

module.exports = {
	listar,
	buscar,
	maisVistos,
	buscarPorId,
	cadastrar,
	atualizarCompleto,
	atualizarParcial,
	excluir,
	adicionarImagem,
	removerImagem
}
