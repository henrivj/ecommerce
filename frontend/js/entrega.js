import { api, formatarPreco, escaparHtml, exigirLogin } from "./api.js"
import { STATUS, ENTREGA, formatarData, formatarDia } from "./pedidos-formatacao.js"

if (!await exigirLogin()) throw new Error("Acesso restrito")
document.querySelector("main").hidden = false

const caixa = document.querySelector("#entrega")
const titulo = document.querySelector("#titulo-entrega")



const linhaEndereco = (e) =>
	`${e.logradouro}, ${e.numero}${e.complemento ? ` - ${e.complemento}` : ""} - ${e.bairro}, ${e.cidade} - ${e.estado}, CEP ${e.cep}`

function mapearHtml(e) {
	const consulta = encodeURIComponent(`${e.logradouro}, ${e.numero}, ${e.bairro}, ${e.cidade} - ${e.estado}, ${e.cep}, Brasil`)
	return `
		<section class="entrega__mapa">
			<h2>Mapa</h2>
			<iframe
				title="Mapa do endereço de entrega"
				src="https://www.google.com/maps?q=${consulta}&output=embed"
				loading="lazy"
				referrerpolicy="no-referrer-when-downgrade"
			></iframe>
			<a href="https://www.google.com/maps?q=${consulta}" target="_blank" rel="noopener"><u>Abrir no Google Maps</u></a>
		</section>`
}

async function renderizar() {
	const id = Number(new URLSearchParams(location.search).get("pedido"))
	if (!Number.isInteger(id) || id <= 0) {
		caixa.innerHTML = '<p>Pedido não informado. <a href="./pedidos.html"><u>Ver meus pedidos</u></a></p>'
		return
	}

	const pedido = await api(`/pedidos/${id}`)
	const entrega = pedido.entrega

	titulo.textContent = `Pedido #${pedido.codPedido}`

	caixa.innerHTML = `
		<div class="entrega">
			<section class="pedido">
				<header class="pedido__cabecalho">
					<h2>Status</h2>
					<span class="pedido__situacao">Pedido: ${STATUS[pedido.status] || pedido.status}</span>
				</header>

				${
					entrega
						? `<dl class="entrega__informacoes">
							<div><dt>Entrega</dt><dd><b class="pedido__situacao">${ENTREGA[entrega.status] || entrega.status}</b></dd></div>
							<div><dt>Previsão (prazo)</dt><dd>${formatarDia(entrega.previsao_entrega)}</dd></div>
							<div><dt>Pedido feito em</dt><dd>${formatarData(pedido.createdAt)}</dd></div>
							<div><dt>Enviado em</dt><dd>${formatarData(entrega.data_envio)}</dd></div>
							<div><dt>Entregue em</dt><dd>${formatarData(entrega.data_entrega)}</dd></div>
							<div><dt>Código de rastreio</dt><dd>${escaparHtml(entrega.codigo_rastreio || "—")}</dd></div>
						</dl>`
						: "<p>Este pedido não tem entrega registrada.</p>"
				}
			</section>

			<section class="pedido">
				<h2>Produtos</h2>
				<div class="moldura-tabela">
					<table>
						<thead><tr><th>Produto</th><th>Qtd.</th><th>Preço unit.</th><th>Subtotal</th></tr></thead>
						<tbody>
							${pedido.itens
								.map(
									(item) => `<tr>
								<td>${escaparHtml(item.nome || "Produto removido")}</td>
								<td>${item.quantidade}</td>
								<td>${formatarPreco(item.preco_unitario)}</td>
								<td>${formatarPreco(item.subtotal)}</td>
							</tr>`
								)
								.join("")}
						</tbody>
					</table>
				</div>

				<div class="resumo-carrinho__linha"><span>Subtotal</span><span>${formatarPreco(pedido.subtotal)}</span></div>
				${
					pedido.desconto > 0
						? `<div class="resumo-carrinho__linha"><span>Desconto${pedido.codigo_cupom ? ` (cupom ${escaparHtml(pedido.codigo_cupom)})` : ""}</span><span>− ${formatarPreco(pedido.desconto)}</span></div>`
						: ""
				}
				<div class="resumo-carrinho__linha"><strong>Total</strong><strong>${formatarPreco(pedido.valor_total)}</strong></div>
			</section>

			${
				entrega
					? `<section class="pedido">
						<h2>Endereço de entrega</h2>
						<p>${escaparHtml(linhaEndereco(entrega))}</p>
					</section>
					${mapearHtml(entrega)}`
					: ""
			}

			<p><a href="./pedidos.html"><u>← Voltar para meus pedidos</u></a></p>
		</div>
	`
}

renderizar().catch((erro) => (caixa.innerHTML = `<p>${escaparHtml(erro.message)}</p>`))
