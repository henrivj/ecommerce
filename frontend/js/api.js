import { API } from "./configuracao.js"

export { API }

export const formatarPreco = (preco) =>
	Number(preco || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

export const escaparHtml = (texto) => String(texto ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function mostrarAviso(mensagem) {
	const elemento = document.createElement("div")
	elemento.className = "aviso"
	elemento.textContent = mensagem
	document.body.append(elemento)
	setTimeout(() => elemento.remove(), 3000)
}

export const obterToken = () => localStorage.getItem("token")
export function obterUsuario() {
	try {
		return JSON.parse(localStorage.getItem("user") || "null")
	} catch {
		return null
	}
}

export function salvarSessao({ token, usuario }) {
	localStorage.setItem("token", token)
	localStorage.setItem("user", JSON.stringify(usuario))
}

export function atualizarUsuario(alteracoes) {
	localStorage.setItem("user", JSON.stringify({ ...obterUsuario(), ...alteracoes }))
}

export function encerrarSessao() {
	localStorage.removeItem("token")
	localStorage.removeItem("user")
}

const enderecoLogin = (proximo) => `./login.html?next=${encodeURIComponent(proximo)}`

async function consultarSessao() {
	if (!obterToken()) return null
	try {
		const { codUsuario, nome, email, tipo } = await api("/usuarios/perfil")
		atualizarUsuario({ codUsuario, nome, email, tipo })
		return { codUsuario, nome, email, tipo }
	} catch {
		return null
	}
}

export async function exigirLogin() {
	if (await consultarSessao()) {
		renderizarNavegacao(obterUsuario())
		return true
	}

	const pagina = location.pathname.split("/").pop() || "index.html"
	location.href = enderecoLogin(pagina + location.search + location.hash)
	return false
}

export async function exigirAdministrador() {
	if (!await exigirLogin()) return false
	if (obterUsuario().tipo === "admin") return true

	location.href = "./index.html"
	return false
}

export async function api(caminho, { method: metodo = "GET", body: corpo } = {}) {
	const cabecalhos = {}
	if (corpo) cabecalhos["Content-Type"] = "application/json"
	const token = obterToken()
	if (token) cabecalhos.Authorization = `Bearer ${token}`

	const resposta = await fetch(API + caminho, { method: metodo, headers: cabecalhos, body: corpo ? JSON.stringify(corpo) : undefined })
	if (resposta.status === 204) return null

	const dados = await resposta.json().catch(() => ({}))
	if (!resposta.ok) {
		if (resposta.status === 401 && obterToken()) encerrarSessao()
		throw new Error(dados.message || `Erro ${resposta.status}`)
	}
	return dados
}

export function obterCarrinho() {
	let bruto
	try {
		bruto = JSON.parse(localStorage.getItem("cart") || "[]")
	} catch {
		bruto = []
	}

	return (Array.isArray(bruto) ? bruto : [])
		.map((i) => ({ idProduto: Number(i?.idProduto ?? i?.id), quantidade: Number(i?.quantidade ?? i?.quantity) }))
		.filter((i) => Number.isInteger(i.idProduto) && i.idProduto > 0 && Number.isInteger(i.quantidade) && i.quantidade > 0)
}

function gravarCarrinho(carrinho) {
	localStorage.setItem("cart", JSON.stringify(carrinho))
	atualizarContagemCarrinho()
}

export function limparCarrinho() {
	localStorage.removeItem("cart")
	atualizarContagemCarrinho()
}

export async function adicionarAoCarrinho(idProduto, quantidade = 1) {
	const produtos = await api("/produtos")
	const produto = produtos.find((p) => p.codProduto === idProduto)

	if (!produto) {
		alert("Este produto não está mais disponível.")
		return false
	}

	if (produto.estoque <= 0) {
		alert(`"${produto.nome}" está sem estoque. Não é possível adicionar ao carrinho.`)
		return false
	}

	const carrinho = obterCarrinho()
	const item = carrinho.find((i) => i.idProduto === idProduto)
	const total = (item ? item.quantidade : 0) + quantidade

	if (total > produto.estoque) {
		alert(`Só temos ${produto.estoque} unidade(s) de "${produto.nome}" em estoque.`)
		return false
	}

	if (item) item.quantidade = total
	else carrinho.push({ idProduto, quantidade })

	gravarCarrinho(carrinho)
	return true
}

export function definirQuantidade(idProduto, quantidade) {
	gravarCarrinho(obterCarrinho().map((i) => (i.idProduto === idProduto ? { ...i, quantidade } : i)))
}

export function removerDoCarrinho(idProduto) {
	gravarCarrinho(obterCarrinho().filter((i) => i.idProduto !== idProduto))
}

export async function carregarCarrinho() {
	const carrinho = obterCarrinho()
	if (!carrinho.length) return { itens: [], quantidadeItens: 0, subtotal: 0 }

	const produtos = await api("/produtos")
	const porCodigo = new Map(produtos.map((p) => [p.codProduto, p]))

	let centavos = 0
	let quantidadeItens = 0

	const itens = carrinho
		.filter((i) => porCodigo.has(i.idProduto))
		.map((i) => {
			const produto = porCodigo.get(i.idProduto)
			const disponivel = i.quantidade <= produto.estoque
			const subtotal = Math.round(produto.preco * 100) * i.quantidade

			if (disponivel) {
				centavos += subtotal
				quantidadeItens += i.quantidade
			}
			return { idProduto: i.idProduto, quantidade: i.quantidade, disponivel, subtotal: subtotal / 100, produto }
		})

	return { itens, quantidadeItens, subtotal: centavos / 100 }
}

function atualizarContagemCarrinho() {
	const elemento = document.querySelector("#quantidade-carrinho")
	if (!elemento) return

	const contagem = obterCarrinho().reduce((soma, i) => soma + i.quantidade, 0)
	elemento.textContent = contagem > 0 ? contagem : ""
}

export async function iniciarNavegacao() {
	renderizarNavegacao(null)
	const usuario = await consultarSessao()
	if (usuario) renderizarNavegacao(usuario)
}

function renderizarNavegacao(usuario) {
	const navegacao = document.querySelector("nav")
	const administrador = usuario?.tipo === "admin"
	const conta = usuario
		? `<a href="./perfil.html" class="navegacao__usuario" title="Meu perfil"><span>${escaparHtml(usuario.nome)}</span></a>
		   <a href="#" id="sair">Sair</a>`
		: '<a href="./login.html">Entrar</a>'

	navegacao.setAttribute("aria-label", administrador ? "Administração" : "Loja")
	navegacao.innerHTML = administrador
		? `<a href="./index.html">Loja</a>
		   <a href="./admin.html#produtos">Produtos</a>
		   <a href="./admin.html#categorias">Categorias</a>
		   <a href="./admin.html#generos">Gêneros</a>
		   <a href="./admin.html#cupons">Cupons</a>
		   <a href="./admin.html#usuarios">Usuários</a>
		   <a href="./vendas.html">Movimentação de Vendas</a>
		   ${conta}`
		: `<a href="./index.html">Início</a>
		   <a href="./produtos.html">Produtos</a>
		   <a href="./carrinho.html">Carrinho <span id="quantidade-carrinho"></span></a>
		   ${usuario ? '<a href="./pedidos.html">Meus pedidos</a>' : ""}
		   ${conta}`

	navegacao.querySelector("#sair")?.addEventListener("click", (evento) => {
		evento.preventDefault()
		encerrarSessao()
		location.href = "./index.html"
	})

	atualizarContagemCarrinho()
}
