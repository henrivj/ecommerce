const servicoCarrinho = require("../services/carrinho.service")
const responder = require("../utils/responder")

const ver = responder(requisicao => servicoCarrinho.ver(requisicao.bearer))

const adicionarItem = responder(requisicao => servicoCarrinho.adicionarItem(requisicao.bearer, requisicao.body), 201)

const mesclar = responder(requisicao => servicoCarrinho.mesclar(requisicao.bearer, requisicao.body))

const alterarQuantidade = responder(requisicao => servicoCarrinho.alterarQuantidade(requisicao.bearer, requisicao.params.id, requisicao.body))

const removerItem = responder(requisicao => servicoCarrinho.removerItem(requisicao.bearer, requisicao.params.id))

const esvaziar = responder(requisicao => servicoCarrinho.esvaziar(requisicao.bearer), 204)

module.exports = {
	ver,
	adicionarItem,
	mesclar,
	alterarQuantidade,
	removerItem,
	esvaziar
}
