import { api, formatarPreco, escaparHtml, mostrarAviso, exigirLogin } from "./api.js"
import { STATUS, ENTREGA, formatarData } from "./pedidos-formatacao.js"

if (!await exigirLogin()) throw new Error("Acesso restrito")
document.querySelector("main").hidden = false

const lista = document.querySelector("#pedidos")


async function renderizar() {
	const pedidos = await api("/pedidos/meus-pedidos")

	if (!pedidos.length) {
		lista.innerHTML = '<p>Você ainda não fez pedidos. <a href="./produtos.html"><u>Ver produtos</u></a></p>'
		return
	}

	lista.innerHTML = pedidos
		.map(
			(pedido) => `
		<article class="pedido">
			<header class="pedido__cabecalho">
				<h2>Pedido #${pedido.codPedido}</h2>
				<span class="pedido__situacao">${STATUS[pedido.status] || pedido.status}</span>
			</header>

			<span>${formatarData(pedido.createdAt)}</span>

			<ul>
				${pedido.itens
					.map(
						(item) => `
					<li>
						<span>${item.quantidade}× ${escaparHtml(item.produto?.nome || "Produto removido")}</span>
						<span>${formatarPreco(item.subtotal)}</span>
					</li>`
					)
					.join("")}
			</ul>

			${pedido.desconto > 0 ? `<span>Cupom ${escaparHtml(pedido.codigo_cupom)}: − ${formatarPreco(pedido.desconto)}</span>` : ""}
			<strong>Total: ${formatarPreco(pedido.valor_total)}</strong>

			${
				pedido.entrega
					? `<div class="pedido__entrega">
						<span>Entrega: <b class="pedido__situacao">${ENTREGA[pedido.entrega.status] || pedido.entrega.status}</b></span>
						<span>Previsão: ${formatarData(pedido.entrega.previsao_entrega)}</span>
					</div>`
					: ""
			}

			<div class="pedido__acoes">
				<a class="botao" href="./entrega.html?pedido=${pedido.codPedido}">Ver entrega</a>
				${pedido.status === "PENDENTE" ? `<button data-cancelar="${pedido.codPedido}">Cancelar pedido</button>` : ""}
			</div>
		</article>
	`
		)
		.join("")
}

lista.addEventListener("click", async (evento) => {
	const botao = evento.target.closest("[data-cancelar]")
	if (!botao || !confirm("Cancelar este pedido?")) return

	try {
		await api(`/pedidos/${botao.dataset.cancelar}/cancelar`, { method: "PATCH" })
		await renderizar()
	} catch (erro) {
		mostrarAviso(erro.message)
	}
})

renderizar().catch((erro) => (lista.innerHTML = `<p>${escaparHtml(erro.message)}</p>`))
