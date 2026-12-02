import { api, formatarPreco, escaparHtml, iniciarNavegacao } from "./api.js"
import { normalizar, cartao, prepararBotoesCarrinho } from "./cartoes.js"

const grade = document.querySelector(".produtos__grade")
const busca = document.querySelector("#busca")
const ordenacao = document.querySelector("#ordenar")
const filtros = document.querySelector(".filtros")

const opcoesCategoria = document.querySelector("#opcoes-categoria")
const opcoesGenero = document.querySelector("#opcoes-genero")

const precoMinimo = document.querySelector('[name="preco-min"]')
const precoMaximo = document.querySelector('[name="preco-max"]')

const rotuloPrecoMinimo = document.querySelector("#preco-minimo")
const rotuloPrecoMaximo = document.querySelector("#preco-maximo")

const botaoAplicar = filtros.querySelector(".filtros__aplicar")

let produtos = []

filtros.querySelectorAll("details").forEach((campo) => (campo.open = true))

async function obterProdutos() {
	grade.innerHTML = "<p>Carregando produtos...</p>"

	try {
		const dados = await api("/produtos")

		produtos = dados.map(normalizar)

		criarFiltros()

		const predefinicao = new URLSearchParams(location.search).get("categoria")
		if (predefinicao) {
			filtros
				.querySelectorAll('[name="categoria"]')
				.forEach(
					(campoEntrada) =>
						(campoEntrada.checked = campoEntrada.value === predefinicao)
				)
		}
		atualizarFaixaPreco()
		renderizarProdutos()
	} catch (erro) {
		console.error("Erro ao buscar produtos:", erro)
		grade.innerHTML = "<p>Erro ao carregar produtos.</p>"
	}
}

const caixaMarcacao = (nome, valor) => `
	<label>
		<input type="checkbox" name="${nome}" value="${escaparHtml(valor)}">
		${escaparHtml(valor)}
	</label>
`

function criarFiltros() {
	const categorias = [
		...new Set(produtos.map((produto) => produto.categoria))
	].filter(Boolean)
	const generos = [...new Set(produtos.flatMap((produto) => produto.generos))]

	opcoesCategoria.innerHTML = categorias
		.map((categoria) => caixaMarcacao("categoria", categoria))
		.join("")
	opcoesGenero.innerHTML = generos
		.map((genero) => caixaMarcacao("genero", genero))
		.join("")
}

function atualizarFaixaPreco() {
	if (!produtos.length) return

	const precos = produtos.map((produto) => produto.preco)

	const minimo = Math.floor(Math.min(...precos))
	const maximo = Math.ceil(Math.max(...precos))

	for (const campo of [precoMinimo, precoMaximo]) {
		campo.min = minimo
		campo.max = maximo
	}
	precoMinimo.value = minimo

	precoMaximo.value = maximo

	rotuloPrecoMinimo.textContent = formatarPreco(minimo)
	rotuloPrecoMaximo.textContent = formatarPreco(maximo)
}

function renderizarProdutos() {
	const categorias = [
		...filtros.querySelectorAll('[name="categoria"]:checked')
	].map((campoEntrada) => campoEntrada.value)
	const generos = [...filtros.querySelectorAll('[name="genero"]:checked')].map(
		(campoEntrada) => campoEntrada.value
	)

	const minimo = Number(precoMinimo.value)
	const maximo = Number(precoMaximo.value)
	const termo = busca.value.toLowerCase()

	const produtosFiltrados = produtos.filter((produto) => {
		const correspondeCategoria =
			!categorias.length || categorias.includes(produto.categoria)
		const correspondeGenero =
			!generos.length ||
			produto.generos.some((genero) => generos.includes(genero))
		const correspondePreco = produto.preco >= minimo && produto.preco <= maximo
		const correspondeBusca = `${produto.nome} ${produto.descricao}`
			.toLowerCase()
			.includes(termo)

		return (
			correspondeCategoria &&
			correspondeGenero &&
			correspondePreco &&
			correspondeBusca
		)
	})

	if (ordenacao.value === "menor") {
		produtosFiltrados.sort((a, b) => a.preco - b.preco)
	}

	if (ordenacao.value === "maior") {
		produtosFiltrados.sort((a, b) => b.preco - a.preco)
	}

	grade.innerHTML = produtosFiltrados.length
		? produtosFiltrados.map(cartao).join("")
		: "<p>Nenhum produto encontrado.</p>"
}

filtros.addEventListener("submit", (evento) => {
	evento.preventDefault()

	botaoAplicar.disabled = true
	botaoAplicar.textContent = "Aplicando..."

	setTimeout(() => {
		renderizarProdutos()

		botaoAplicar.disabled = false
		botaoAplicar.textContent = "Aplicar filtros"
	}, 0)
})

filtros.addEventListener("reset", () => {
	setTimeout(() => {
		busca.value = ""

		precoMinimo.value = precoMinimo.min
		precoMaximo.value = precoMaximo.max

		rotuloPrecoMinimo.textContent = formatarPreco(Number(precoMinimo.value))
		rotuloPrecoMaximo.textContent = formatarPreco(Number(precoMaximo.value))

		renderizarProdutos()
	}, 0)
})

busca.addEventListener("input", renderizarProdutos)
ordenacao.addEventListener("change", renderizarProdutos)

for (const [campo, limite, rotulo, ultrapassa] of [
	[
		precoMinimo,
		precoMaximo,
		rotuloPrecoMinimo,
		(valor, maximo) => valor > maximo
	],
	[
		precoMaximo,
		precoMinimo,
		rotuloPrecoMaximo,
		(valor, minimo) => valor < minimo
	]
]) {
	campo.addEventListener("input", () => {
		if (ultrapassa(Number(campo.value), Number(limite.value)))
			campo.value = limite.value
		rotulo.textContent = formatarPreco(Number(campo.value))
		renderizarProdutos()
	})
}

prepararBotoesCarrinho(grade)

iniciarNavegacao()
obterProdutos()
