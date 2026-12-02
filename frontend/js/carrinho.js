import { api, obterToken, formatarPreco, escaparHtml, carregarCarrinho, definirQuantidade, removerDoCarrinho, limparCarrinho, mostrarAviso, iniciarNavegacao } from "./api.js"

const lista = document.querySelector("#itens-carrinho")
const resumo = document.querySelector("#resumo-carrinho")
const campoSubtotal = document.querySelector("#subtotal")
const linhaDesconto = document.querySelector("#linha-desconto")
const campoDesconto = document.querySelector("#desconto")
const campoTotal = document.querySelector("#total")
const campoCupom = document.querySelector("#cupom")
const botaoCupom = document.querySelector("#aplicar-cupom")
const botaoFinalizar = document.querySelector("#finalizar-pedido")

let carrinho = null
let cupom = null

const itensPedido = () => carrinho.itens.map((item) => ({ idProduto: item.idProduto, quantidade: item.quantidade }))

async function renderizar() {
	carrinho = await carregarCarrinho()

	if (!carrinho.itens.length) {
		lista.innerHTML = '<p>Seu carrinho está vazio. <a href="./produtos.html"><u>Ver produtos</u></a></p>'
		resumo.hidden = true
		return
	}

	resumo.hidden = false

	lista.innerHTML = carrinho.itens
		.map(
			(item) => `
		<article class="item-carrinho ${item.disponivel ? "" : "indisponivel"}">
			<img src="${escaparHtml(item.produto.imagem_principal)}" alt="">

			<div>
				<h2>${escaparHtml(item.produto.nome)}</h2>
				<span>${formatarPreco(item.produto.preco)}</span>
				${item.disponivel ? "" : `<p>Indisponível (estoque: ${item.produto.estoque}). Ajuste ou remova.</p>`}
			</div>

			<div class="item-carrinho__quantidade">
				<button data-acao="diminuir" data-id="${item.idProduto}" aria-label="Diminuir" ${item.quantidade <= 1 ? "disabled" : ""}>−</button>
				<span>${item.quantidade}</span>
				<button data-acao="aumentar" data-id="${item.idProduto}" aria-label="Aumentar">+</button>
			</div>

			<strong>${formatarPreco(item.subtotal)}</strong>

			<button data-acao="remover" data-id="${item.idProduto}" aria-label="Remover">×</button>
		</article>
	`
		)
		.join("")

	exibirTotais(null)
}

function exibirTotais(validado) {
	cupom = validado ? validado.codigo : null

	campoSubtotal.textContent = formatarPreco(carrinho.subtotal)
	linhaDesconto.hidden = !validado
	campoDesconto.textContent = validado ? `− ${formatarPreco(validado.desconto)}` : ""
	campoTotal.textContent = formatarPreco(validado ? validado.total : carrinho.subtotal)
}

lista.addEventListener("click", async (evento) => {
	const botao = evento.target.closest("button[data-acao]")
	if (!botao) return

	const id = Number(botao.dataset.id)
	const item = carrinho.itens.find((i) => i.idProduto === id)

	try {
		if (botao.dataset.acao === "remover") removerDoCarrinho(id)

		if (botao.dataset.acao === "aumentar") {

			if (item.quantidade + 1 > item.produto.estoque) {
				return alert(`Só temos ${item.produto.estoque} unidade(s) de "${item.produto.nome}" em estoque.`)
			}
			definirQuantidade(id, item.quantidade + 1)
		}

		if (botao.dataset.acao === "diminuir") definirQuantidade(id, item.quantidade - 1)

		campoCupom.value = ""
		await renderizar()
	} catch (erro) {
		mostrarAviso(erro.message)
	}
})

botaoCupom.addEventListener("click", async () => {
	if (!obterToken()) return mostrarAviso("Entre na sua conta para usar um cupom")
	if (!campoCupom.value.trim()) return

	try {
		exibirTotais(
			await api("/cupons/validar", {
				method: "POST",
				body: { codigo: campoCupom.value.trim(), itens: itensPedido() }
			})
		)
		mostrarAviso("Cupom aplicado")
	} catch (erro) {
		exibirTotais(null)
		mostrarAviso(erro.message)
	}
})

botaoFinalizar.addEventListener("click", async () => {
	if (!obterToken()) {
		location.href = "./login.html?next=carrinho.html"
		return
	}

	if (carrinho.itens.some((item) => !item.disponivel)) {
		return mostrarAviso("Ajuste os itens indisponíveis antes de finalizar")
	}

	botaoFinalizar.disabled = true

	try {
		const corpo = { itens: itensPedido() }
		if (cupom) corpo.codigo_cupom = cupom

		const pedido = await api("/pedidos", { method: "POST", body: corpo })

		limparCarrinho()
		location.href = `./entrega.html?pedido=${pedido.codPedido}`
	} catch (erro) {
		mostrarAviso(erro.message)
		botaoFinalizar.disabled = false
		renderizar().catch(() => {})
	}
})

iniciarNavegacao()
renderizar().catch(() => (lista.innerHTML = "<p>Erro ao carregar o carrinho.</p>"))
