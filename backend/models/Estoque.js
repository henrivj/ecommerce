const { DataTypes } = require("sequelize")
const conexao = require("../db/conn")

module.exports = conexao.define("movimentacaoEstoque", {
	codEstoque: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
	idProduto: { type: DataTypes.INTEGER, allowNull: false },
	variacao: { type: DataTypes.INTEGER, allowNull: false },
	saldo: { type: DataTypes.INTEGER, allowNull: false },
	motivo: { type: DataTypes.ENUM("CADASTRO", "AJUSTE", "ENTRADA", "SAIDA", "VENDA", "CANCELAMENTO"), allowNull: false }
}, { tableName: "estoque", updatedAt: false })
