import { api, iniciarNavegacao } from "./api.js"
import { normalizar, cartao, prepararBotoesCarrinho } from "./cartoes.js"

async function preencherProdutos(seletor, caminho) {
	const faixa = document.querySelector(seletor)

	try {
		const produtos = (await api(caminho)).map(normalizar)

		if (!produtos.length) {
			faixa.closest("section").hidden = true
			return
		}

		faixa.innerHTML = produtos.map(cartao).join("")
		prepararBotoesCarrinho(faixa)
	} catch {
		faixa.innerHTML = "<p>Erro ao carregar produtos.</p>"
	}
}

iniciarNavegacao()
preencherProdutos("#destaques", "/produtos/mais-vistos?limite=6")
preencherProdutos("#promocoes", "/produtos?promocao=true&limite=9")
