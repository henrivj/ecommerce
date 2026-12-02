const { DataTypes } = require("sequelize")
const conexao = require("../db/conn")

const Avaliacao = conexao.define(
	"avaliacao",
	{
		codAvaliacao: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		idUsuario: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "usuarios",
				key: "codUsuario"
			}
		},
		idProduto: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "produtos",
				key: "codProduto"
			}
		},
		nota: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		comentario: {
			type: DataTypes.TEXT,
			allowNull: true
		}
	},
	{
		tableName: "avaliacoes",
		indexes: [
			{ name: "avaliacoes_usuario_produto_unique", unique: true, fields: ["idUsuario", "idProduto"] }
		]
	}
)

module.exports = Avaliacao
