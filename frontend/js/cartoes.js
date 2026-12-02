import { escaparHtml, formatarPreco, adicionarAoCarrinho, mostrarAviso } from "./api.js"

export const normalizar = (p) => ({
	id: p.codProduto,
	nome: p.nome,
	descricao: p.descricao,
	categoria: p.categoria?.nome || "",
	generos: p.genero ? [p.genero.nome] : [],
	preco: p.preco,
	imagem: p.imagem_principal,
	estoque: p.estoque,
	promocao: p.promocao
})

export function cartao(produto) {
	const rotulo = produto.estoque ? "Adicionar ao carrinho" : "Esgotado"
	return `
	<article class="produto" data-categoria="${escaparHtml(produto.categoria)}">
		<div class="produto__imagem">
			<img src="${escaparHtml(produto.imagem)}" alt="${escaparHtml(produto.nome)}" loading="lazy">
		</div>

		<div class="produto__informacoes">
			<span class="produto__categoria">
				${escaparHtml(produto.categoria)}
				${produto.promocao ? '<b class="produto__promocao">Promoção</b>' : ""}
			</span>

			<h2>${escaparHtml(produto.nome)}</h2>

			<p>${escaparHtml(produto.descricao)}</p>

			<span class="produto__genero">${escaparHtml(produto.generos.join(", "))}</span>

			<div class="produto__rodape">
				<strong class="produto__preco">${formatarPreco(produto.preco)}</strong>

				<button
					class="produto__carrinho"
					aria-label="${rotulo}"
					title="${rotulo}"
					data-id="${produto.id}"
				>
					<i class="icone-adicionar-carrinho"></i>
				</button>
			</div>
		</div>
	</article>
`
}

export function prepararBotoesCarrinho(recipiente) {
	recipiente.addEventListener("click", async (evento) => {
		const botao = evento.target.closest(".produto__carrinho")
		if (!botao) return

		botao.disabled = true

		try {
			if (await adicionarAoCarrinho(Number(botao.dataset.id))) mostrarAviso("Adicionado ao carrinho")
		} catch (erro) {
			mostrarAviso(erro.message)
		} finally {
			botao.disabled = false
		}
	})
}
