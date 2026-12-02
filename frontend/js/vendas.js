import { api, formatarPreco, escaparHtml, mostrarAviso, exigirAdministrador } from "./api.js"
import { formatarData, formatarDia } from "./pedidos-formatacao.js"

if (!await exigirAdministrador()) throw new Error("Acesso restrito")
document.querySelector("main").hidden = false

const $ = (seletor) => document.querySelector(seletor)

const STATUS_PEDIDO = ["PENDENTE", "PAGO", "ENVIADO", "ENTREGUE", "CANCELADO"]
const STATUS_ENTREGA = ["PREPARANDO", "EM_TRANSITO", "ENTREGUE", "CANCELADA"]

let pedidos = []
let relatorio = { porCategoria: [], porMes: [] }
const graficos = {}

const opcoes = (lista, selecionado) => lista.map((s) => `<option ${s === selecionado ? "selected" : ""}>${s}</option>`).join("")

async function carregar() {
	try {

		const [listaPedidos, vendas, estoque] = await Promise.all([
			api("/pedidos"), api("/relatorios/vendas"), api("/relatorios/estoque")
		])
		pedidos = listaPedidos
		relatorio = vendas
		$("#estoque").innerHTML = estoque.map((produto) =>
			`<tr><td>${escaparHtml(produto.nome)}</td><td>${escaparHtml(produto.categoria?.nome || "Sem categoria")}</td><td>${produto.estoque}</td></tr>`
		).join("") || '<tr><td colspan="3">Nenhum produto cadastrado.</td></tr>'
	} catch (erro) {
		mostrarAviso(erro.message)
		pedidos = []
	}

	renderizarIndicadores()
	renderizarGraficos()
	renderizarTabela()
}

const validos = () => pedidos.filter((pedido) => pedido.status !== "CANCELADO")

function renderizarIndicadores() {
	const vendidos = validos()
	const faturamento = vendidos.reduce((soma, pedido) => soma + pedido.valor_total, 0)
	const pendentes = pedidos.filter((pedido) => pedido.status === "PENDENTE").length
	const emTransito = pedidos.filter((pedido) => pedido.entrega?.status === "EM_TRANSITO").length

	const indicador = (rotulo, valor) => `<article class="indicador"><span>${rotulo}</span><strong>${valor}</strong></article>`

	$("#indicadores").innerHTML =
		indicador("Pedidos", pedidos.length) +
		indicador("Faturamento", formatarPreco(faturamento)) +
		indicador("Pendentes", pendentes) +
		indicador("Em trânsito", emTransito)
}

function renderizarGrafico(chave, seletorTela, configuracao) {
	const canvas = $(seletorTela)
	if (canvas.hidden) return
	graficos[chave]?.destroy()

	if (typeof Chart === "undefined") {
		canvas.insertAdjacentText("afterend", "Não foi possível carregar os gráficos.")
		canvas.hidden = true
		return
	}
	graficos[chave] = new Chart(canvas, configuracao)
}

function renderizarGraficos() {
	renderizarGrafico("categoria", "#grafico-categoria", {
		type: "bar",
		data: {
			labels: relatorio.porCategoria.map(({ categoria }) => categoria),
			datasets: [{ label: "Vendas (R$)", data: relatorio.porCategoria.map(({ total }) => total), backgroundColor: "#000" }]
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			plugins: { legend: { display: false } },
			scales: { y: { beginAtZero: true, ticks: { callback: (v) => formatarPreco(v) } } }
		}
	})

	renderizarGrafico("mes", "#grafico-mes", {
		type: "line",
		data: {
			labels: relatorio.porMes.map(({ mes }) => mes.split("-").reverse().join("/")),
			datasets: [
				{
					label: "Faturamento (R$)",
					data: relatorio.porMes.map(({ total }) => total),
					borderColor: "#000",
					backgroundColor: "#000",
					borderWidth: 3,
					tension: 0.2
				}
			]
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			plugins: { legend: { display: false } },
			scales: { y: { beginAtZero: true, ticks: { callback: (v) => formatarPreco(v) } } }
		}
	})
}

function renderizarTabela() {
	const filtro = $("#filtro-situacao").value
	const linhas = filtro ? pedidos.filter((pedido) => pedido.status === filtro) : pedidos

	$("#pedidos").innerHTML = `
		<thead><tr>
			<th>#</th><th>Cliente</th><th>Data</th><th>Itens</th><th>Total</th><th>Pedido</th><th>Entrega</th><th>Prazo / rastreio</th>
		</tr></thead>
		<tbody>
			${
				linhas
					.map(
						(pedido) => `<tr>
				<td>${pedido.codPedido}</td>
				<td>${escaparHtml(pedido.usuario?.nome || "")}</td>
				<td>${formatarData(pedido.createdAt)}</td>
				<td>${pedido.itens.map((i) => `${i.quantidade}× ${escaparHtml(i.nome || "Produto removido")}`).join("<br>")}</td>
				<td>${formatarPreco(pedido.valor_total)}${pedido.codigo_cupom ? `<br>cupom ${escaparHtml(pedido.codigo_cupom)}` : ""}</td>
				<td><select data-pedido="${pedido.codPedido}" aria-label="Status do pedido ${pedido.codPedido}">${opcoes(STATUS_PEDIDO, pedido.status)}</select></td>
				<td>${
					pedido.entrega
						? `<select data-entrega="${pedido.entrega.codEntrega}" aria-label="Status da entrega do pedido ${pedido.codPedido}">${opcoes(STATUS_ENTREGA, pedido.entrega.status)}</select>`
						: "—"
				}</td>
				<td>${
					pedido.entrega
						? `${formatarDia(pedido.entrega.previsao_entrega)}<br>${escaparHtml(pedido.entrega.codigo_rastreio || "sem rastreio")}<br>
						   <button type="button" data-editar="${pedido.entrega.codEntrega}">Editar</button>`
						: "—"
				}</td>
			</tr>`
					)
					.join("") || '<tr><td colspan="8">Nenhum pedido encontrado.</td></tr>'
			}
		</tbody>`
}

$("#filtro-situacao").addEventListener("change", renderizarTabela)

$("#pedidos").addEventListener("change", async (evento) => {
	const seletor = evento.target.closest("select")
	if (!seletor) return

	try {
		if (seletor.dataset.pedido) {
			await api(`/pedidos/${seletor.dataset.pedido}/status`, { method: "PATCH", body: { status: seletor.value } })
		} else if (seletor.dataset.entrega) {
			await api(`/entregas/${seletor.dataset.entrega}`, { method: "PATCH", body: { status: seletor.value } })
		} else {
			return
		}
		mostrarAviso("Status atualizado")
	} catch (erro) {
		mostrarAviso(erro.message)
	}
	carregar()
})

const janela = $("#janela")
const formulario = $("#formulario-entrega")
let emEdicao = null

$("#pedidos").addEventListener("click", (evento) => {
	const botao = evento.target.closest("[data-editar]")
	if (!botao) return

	emEdicao = pedidos.find((pedido) => pedido.entrega?.codEntrega === Number(botao.dataset.editar))
	$("#titulo-janela").textContent = `Entrega do pedido #${emEdicao.codPedido}`
	formulario.elements.previsao_entrega.value = String(emEdicao.entrega.previsao_entrega || "").slice(0, 10)
	formulario.elements.codigo_rastreio.value = emEdicao.entrega.codigo_rastreio || ""
	formulario.querySelector(".formulario__erro").textContent = ""
	janela.showModal()
})

formulario.addEventListener("submit", async (evento) => {
	evento.preventDefault()

	try {
		await api(`/entregas/${emEdicao.entrega.codEntrega}`, {
			method: "PATCH",
			body: {
				previsao_entrega: formulario.elements.previsao_entrega.value || null,
				codigo_rastreio: formulario.elements.codigo_rastreio.value.trim()
			}
		})
		janela.close()
		mostrarAviso("Entrega atualizada")
		carregar()
	} catch (erro) {
		formulario.querySelector(".formulario__erro").textContent = erro.message
	}
})

$("#cancelar").addEventListener("click", () => janela.close())

carregar()
