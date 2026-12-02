export const STATUS = { PENDENTE: "Pendente", PAGO: "Pago", ENVIADO: "Enviado", ENTREGUE: "Entregue", CANCELADO: "Cancelado" }
export const ENTREGA = { PREPARANDO: "Preparando", EM_TRANSITO: "Em trânsito", ENTREGUE: "Entregue", CANCELADA: "Cancelada" }
export const formatarData = (valor) => (valor ? new Date(valor).toLocaleDateString("pt-BR") : "—")
export const formatarDia = (valor) => (valor ? String(valor).slice(0, 10).split("-").reverse().join("/") : "—")
