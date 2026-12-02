const { Op } = require("sequelize")
const { Avaliacao, Produto, Usuario, Pedido, ItemPedido } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")

const { idProdutoValido: paraId } = require("../utils/validacoes")

async function listarDoProduto(idProduto) {
	const id = paraId(idProduto)

	const produto = await Produto.findByPk(id)
	if (!produto || !produto.ativo) {
		throw new ErroAplicacao("Produto não encontrado", 404)
	}

	const avaliacoes = await Avaliacao.findAll({
		where: { idProduto: id },
		include: [{ model: Usuario, as: "usuario", attributes: ["codUsuario", "nome"] }],
		order: [["createdAt", "DESC"]]
	})

	const total = avaliacoes.length
	const soma = avaliacoes.reduce((acumulador, a) => acumulador + a.nota, 0)

	return {
		idProduto: id,
		total,
		media: total ? Math.round((soma / total) * 10) / 10 : null,
		avaliacoes
	}
}

async function avaliar(idUsuario, { idProduto, nota, comentario }) {
	const id = paraId(idProduto)

	const notaNumero = Number(nota)
	if (!Number.isInteger(notaNumero) || notaNumero < 1 || notaNumero > 5) {
		throw new ErroAplicacao("A nota precisa ser um número inteiro de 1 a 5")
	}

	const comentarioLimpo = String(comentario ?? "").trim() || null
	if (comentarioLimpo && comentarioLimpo.length > 1000) {
		throw new ErroAplicacao("O comentário pode ter no máximo 1000 caracteres")
	}

	const produto = await Produto.findByPk(id)
	if (!produto) {
		throw new ErroAplicacao("Produto não encontrado", 404)
	}

	const comprou = await ItemPedido.count({
		where: { idProduto: id },
		include: [
			{
				model: Pedido,
				as: "pedido",
				required: true,
				where: { idUsuario, status: { [Op.in]: ["PAGO", "ENVIADO", "ENTREGUE"] } }
			}
		]
	})
	if (comprou === 0) {
		throw new ErroAplicacao("Só quem comprou este produto pode avaliar", 403)
	}

	const existente = await Avaliacao.findOne({ where: { idUsuario, idProduto: id } })
	if (existente) {
		await existente.update({ nota: notaNumero, comentario: comentarioLimpo })
		return { avaliacao: existente, criada: false }
	}

	const avaliacao = await Avaliacao.create({ idUsuario, idProduto: id, nota: notaNumero, comentario: comentarioLimpo })
	return { avaliacao, criada: true }
}

async function remover(idUsuario, idProduto) {
	const apagadas = await Avaliacao.destroy({ where: { idUsuario, idProduto: paraId(idProduto) } })
	if (apagadas === 0) {
		throw new ErroAplicacao("Você não avaliou esse produto", 404)
	}
}

module.exports = { listarDoProduto, avaliar, remover }
