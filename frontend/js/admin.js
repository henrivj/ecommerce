import { api, obterToken, formatarPreco, escaparHtml, mostrarAviso, exigirAdministrador } from "./api.js"

if (!await exigirAdministrador()) throw new Error("Acesso restrito")
document.querySelector("main").hidden = false

const $ = (seletor) => document.querySelector(seletor)
const formulario = $("#formulario-admin")
const janela = $("#janela")

const formatarData = (valor) => (valor ? new Date(valor).toLocaleDateString("pt-BR") : "")
const referencias = { categorias: [], generos: [] }

const RECURSOS = {
	produtos: {
		titulo: "Produtos", singular: "produto", caminho: "/produtos", id: "codProduto",
		listar: () => api("/produtos?inativos=true"),
		buscar: (nome) => api(`/produtos/buscar?nome=${encodeURIComponent(nome)}&inativos=true`),
		acoesExtras: () => [["entrada", "Entrada"], ["saida", "Saída"]],
		executar: {

			entrada: (r) => movimentarEstoque(r, 1),
			saida: (r) => movimentarEstoque(r, -1)
		},
		colunas: [
			["Produto", (r) => escaparHtml(r.nome)],
			["Categoria", (r) => escaparHtml(r.categoria?.nome || "")],
			["Gênero", (r) => escaparHtml(r.genero?.nome || "—")],
			["Preço", (r) => formatarPreco(r.preco)],
			["Estoque", (r) => r.estoque],
			["Situação", (r) => (r.ativo ? "Ativo" : "Inativo") + (r.promocao ? " · Promoção" : "")]
		],
		campos: [
			{ nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true },
			{ nome: "descricao", rotulo: "Descrição", tipo: "textarea", obrigatorio: true },
			{ nome: "preco", rotulo: "Preço (R$)", tipo: "number", passo: "0.01", obrigatorio: true },
			{ nome: "estoque", rotulo: "Estoque", tipo: "number", passo: "1", obrigatorio: true },
			{ nome: "idCategoria", rotulo: "Categoria", tipo: "select", obrigatorio: true, opcoes: () => referencias.categorias.map((c) => [c.codCategoria, c.nome]) },
			{ nome: "idGenero", rotulo: "Gênero (opcional)", tipo: "select", opcoes: () => referencias.generos.map((g) => [g.codGenero, g.nome]) },
			{ nome: "imagem_principal", rotulo: "Imagem principal (URL)", tipo: "text", obrigatorio: true },
			{ nome: "promocao", rotulo: "Em promoção", tipo: "checkbox" },
			{ nome: "ativo", rotulo: "Ativo (aparece na loja)", tipo: "checkbox", padrao: true }
		]
	},

	categorias: {
		titulo: "Categorias", singular: "categoria", caminho: "/categorias", id: "codCategoria",
		buscar: (nome) => api(`/categorias/buscar?nome=${encodeURIComponent(nome)}`),
		colunas: [["Nome", (r) => escaparHtml(r.nome)], ["Descrição", (r) => escaparHtml(r.descricao)]],
		campos: [
			{ nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true },
			{ nome: "descricao", rotulo: "Descrição", tipo: "textarea", obrigatorio: true }
		]
	},

	generos: {
		titulo: "Gêneros", singular: "gênero", somenteCadastroConsulta: true, caminho: "/generos", id: "codGenero",
		colunas: [["Nome", (r) => escaparHtml(r.nome)]],
		campos: [{ nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true }]
	},

	cupons: {
		titulo: "Cupons", singular: "cupom", caminho: "/cupons", id: "codCupom",
		colunas: [
			["Código", (r) => escaparHtml(r.codigo)],
			["Desconto", (r) => `${Number(r.desconto)}%`],
			["Validade", (r) => formatarData(r.validade)],
			["Usos restantes", (r) => r.usos],
			["Situação", (r) => (r.ativo ? "Ativo" : "Inativo")]
		],
		campos: [
			{ nome: "codigo", rotulo: "Código", tipo: "text", obrigatorio: true },
			{ nome: "desconto", rotulo: "Desconto (%)", tipo: "number", passo: "0.01", obrigatorio: true },
			{ nome: "validade", rotulo: "Válido até", tipo: "date", obrigatorio: true },
			{ nome: "usos", rotulo: "Quantidade de usos", tipo: "number", passo: "1", obrigatorio: true },
			{ nome: "ativo", rotulo: "Ativo", tipo: "checkbox", padrao: true }
		]
	},

	usuarios: {
		titulo: "Usuários", singular: "usuário", caminho: "/usuarios", id: "codUsuario",
		buscar: (nome) => api(`/usuarios/buscar?nome=${encodeURIComponent(nome)}`),
		colunas: [["Nome", (r) => escaparHtml(r.nome)], ["E-mail", (r) => escaparHtml(r.email)], ["CPF", (r) => escaparHtml(r.cpf)], ["Tipo", (r) => r.tipo]],
		acoesExtras: (r) => [["tipo", r.tipo === "admin" ? "Tornar usuário" : "Tornar admin"]],
		executar: { tipo: (r) => api(`/usuarios/${r.codUsuario}/tipo`, { method: "PATCH", body: { tipo: r.tipo === "admin" ? "user" : "admin" } }) }
	}
}

const recursoDoEndereco = () => {
	const [recurso] = location.hash.slice(1).split("/")
	return Object.hasOwn(RECURSOS, recurso) ? recurso : "produtos"
}

let recursoAtual = recursoDoEndereco()
let linhas = []
let emEdicao = null
let termoBusca = ""
let ultimaConsulta = 0

async function movimentarEstoque(linha, sinal) {
	const texto = prompt(`${sinal > 0 ? "Entrada" : "Saída"} de estoque de "${linha.nome}" (atual: ${linha.estoque}). Quantidade:`)
	if (texto === null) return

	const quantidade = Number(texto)
	if (!Number.isInteger(quantidade) || quantidade <= 0) throw new Error("Informe um número inteiro maior que zero")

	const { saldo } = await api("/estoque", {
		method: "POST",
		body: { idProduto: linha.codProduto, tipo: sinal > 0 ? "ENTRADA" : "SAIDA", quantidade }
	})
	mostrarAviso(`Estoque de "${linha.nome}": ${saldo}`)
}

async function carregar() {
	const consulta = ++ultimaConsulta
	const r = RECURSOS[recursoAtual]
	$("#titulo").textContent = r.titulo
	$("#novo").hidden = !r.campos
	$("#tabela").innerHTML = "<tbody><tr><td>Carregando...</td></tr></tbody>"

	let resultado
	try {
		if (termoBusca && !/^\d+$/.test(termoBusca) && r.buscar) {
			resultado = await r.buscar(termoBusca)
		} else {
			resultado = await (r.listar ? r.listar() : api(r.caminho))
			if (termoBusca) {
				const termoNormalizado = termoBusca.toLocaleLowerCase("pt-BR")
				resultado = resultado.filter((registro) =>
					String(registro[r.id]) === termoBusca ||
					String(registro.nome || registro.codigo || "").toLocaleLowerCase("pt-BR").includes(termoNormalizado)
				)
			}
		}
	} catch (erro) {
		if (consulta !== ultimaConsulta) return
		if (!obterToken()) return (location.href = "./login.html?next=admin.html")
		mostrarAviso(erro.message)
		resultado = []
	}
	if (consulta !== ultimaConsulta) return
	linhas = resultado

	const temAcoes = !r.somenteCadastroConsulta && (r.campos || r.acoesExtras || r.permiteExcluir !== false)

	$("#tabela").innerHTML = `
		<thead><tr><th>ID</th>${r.colunas.map(([titulo]) => `<th>${titulo}</th>`).join("")}${temAcoes ? "<th>Ações</th>" : ""}</tr></thead>
		<tbody>
			${linhas
				.map(
					(linha) => `<tr>
				<td>${linha[r.id]}</td>
				${r.colunas.map(([, celula]) => `<td>${celula(linha)}</td>`).join("")}
				${temAcoes ? `<td><div class="acoes">
					${r.campos ? `<button data-acao="editar" data-id="${linha[r.id]}">Editar</button>` : ""}
					${(r.acoesExtras ? r.acoesExtras(linha) : []).map(([chave, rotulo]) => `<button data-acao="${chave}" data-id="${linha[r.id]}">${rotulo}</button>`).join("")}
					${r.permiteExcluir !== false ? `<button data-acao="excluir" data-id="${linha[r.id]}">Excluir</button>` : ""}
				</div></td>` : ""}
			</tr>`
				)
				.join("") || `<tr><td colspan="${r.colunas.length + (temAcoes ? 2 : 1)}">Nada cadastrado.</td></tr>`}
		</tbody>`
}

$("#caixa-busca").addEventListener("submit", (evento) => {
	evento.preventDefault()
	termoBusca = $("#busca").value.trim()
	carregar()
})

function seguirNavegacao() {
	if (janela.open) janela.close()
	recursoAtual = recursoDoEndereco()
	termoBusca = ""
	$("#busca").value = ""
	carregar()
	if (location.hash.endsWith("/cadastrar") && RECURSOS[recursoAtual].campos) {
		history.replaceState(null, "", `#${recursoAtual}`)
		abrirFormulario().catch((erro) => mostrarAviso(erro.message))
	}
}

window.addEventListener("hashchange", seguirNavegacao)

$("#tabela").addEventListener("click", async (evento) => {
	const botao = evento.target.closest("button[data-acao]")
	if (!botao) return

	const r = RECURSOS[recursoAtual]
	const linha = linhas.find((item) => String(item[r.id]) === botao.dataset.id)
	const acao = botao.dataset.acao

	if (acao === "editar") return abrirFormulario(linha).catch((erro) => mostrarAviso(erro.message))

	try {
		if (acao === "excluir") {
			if (!confirm(`Excluir ${r.singular}?`)) return
			await api(`${r.caminho}/${linha[r.id]}`, { method: "DELETE" })
			mostrarAviso("Excluído")
		} else {
			await r.executar[acao](linha)
		}
	} catch (erro) {
		mostrarAviso(erro.message)
	}
	carregar()
})

function htmlCampo(f) {
	const exigencia = f.obrigatorio ? "required" : ""

	if (f.tipo === "checkbox") {
		return `<label class="formulario__marcacao"><input type="checkbox" name="${f.nome}"> ${f.rotulo}</label>`
	}
	if (f.tipo === "textarea") {
		return `<label>${f.rotulo}<textarea name="${f.nome}" rows="3" ${exigencia}></textarea></label>`
	}
	if (f.tipo === "select") {
		const opcoes = f.opcoes().map(([valor, rotulo]) => `<option value="${valor}">${escaparHtml(rotulo)}</option>`).join("")
		return `<label>${f.rotulo}<select name="${f.nome}" ${exigencia}><option value="">${f.obrigatorio ? "Selecione" : "Nenhum"}</option>${opcoes}</select></label>`
	}
	return `<label>${f.rotulo}<input type="${f.tipo}" name="${f.nome}" ${f.passo ? `step="${f.passo}"` : ""} ${exigencia}></label>`
}

async function abrirFormulario(linha = null) {
	const recursoFormulario = recursoAtual
	const r = RECURSOS[recursoFormulario]
	emEdicao = linha

	if (recursoFormulario === "produtos") {
		const [categorias, generos] = await Promise.all([api("/categorias"), api("/generos")])
		if (recursoAtual !== recursoFormulario || janela.open) return
		Object.assign(referencias, { categorias, generos })
	}

	$("#titulo-janela").textContent = `${linha ? "Editar" : "Cadastrar"} ${r.singular}`
	$("#campos").innerHTML = r.campos.map(htmlCampo).join("")
	$("#extras").innerHTML = ""
	formulario.querySelector(".formulario__erro").textContent = ""

	for (const f of r.campos) {
		const elemento = formulario.elements[f.nome]
		const valor = linha ? linha[f.nome] : f.padrao

		if (f.tipo === "checkbox") elemento.checked = Boolean(valor)
		else if (valor !== undefined && valor !== null) elemento.value = f.tipo === "date" ? String(valor).slice(0, 10) : valor
	}

	if (recursoAtual === "produtos" && linha) renderizarImagens()
	janela.showModal()
}

function lerFormulario(campos) {
	const corpo = {}

	for (const f of campos) {
		const elemento = formulario.elements[f.nome]

		if (f.tipo === "checkbox") {
			corpo[f.nome] = elemento.checked
		} else {
			const valor = elemento.value.trim()
			corpo[f.nome] = f.tipo === "number" || f.tipo === "select" ? (valor === "" ? null : Number(valor)) : valor
		}
	}
	return corpo
}

formulario.addEventListener("submit", async (evento) => {
	evento.preventDefault()

	const r = RECURSOS[recursoAtual]

	try {
		await api(emEdicao ? `${r.caminho}/${emEdicao[r.id]}` : r.caminho, {
			method: emEdicao ? "PUT" : "POST",
			body: lerFormulario(r.campos)
		})
		janela.close()
		mostrarAviso("Salvo")
		carregar()
	} catch (erro) {
		formulario.querySelector(".formulario__erro").textContent = erro.message
	}
})

$("#novo").addEventListener("click", () => abrirFormulario().catch((erro) => mostrarAviso(erro.message)))
$("#cancelar").addEventListener("click", () => janela.close())

async function renderizarImagens() {
	const caixa = $("#extras")

	try {
		const produto = await api(`/produtos/${emEdicao.codProduto}`)

		caixa.innerHTML = `
			<h3>Imagens extras</h3>
			<ul class="imagens">
				${(produto.imagens || [])
					.map((i) => `<li><img src="${escaparHtml(i.url_imagem)}" alt=""><button type="button" data-remover-imagem="${i.codImagemProduto}">Remover</button></li>`)
					.join("")}
			</ul>
			<div class="resumo-carrinho__cupom">
				<input type="text" id="nova-imagem" placeholder="URL da imagem" />
				<button type="button" id="adicionar-imagem">Adicionar</button>
			</div>`
	} catch (erro) {
		caixa.textContent = erro.message
	}
}

$("#extras").addEventListener("click", async (evento) => {
	try {
		const remover = evento.target.closest("[data-remover-imagem]")

		if (remover) {
			await api(`/produtos/imagens/${remover.dataset.removerImagem}`, { method: "DELETE" })
		} else if (evento.target.closest("#adicionar-imagem")) {
			const url = $("#nova-imagem").value.trim()
			if (!url) return
			await api(`/produtos/${emEdicao.codProduto}/imagens`, { method: "POST", body: { url_imagem: url } })
		} else {
			return
		}

		renderizarImagens()
	} catch (erro) {
		mostrarAviso(erro.message)
	}
})

seguirNavegacao()
