const { DataTypes } = require("sequelize")
const conexao = require("../db/conn")

const Carrinho = conexao.define(
	"carrinho",
	{
		codCarrinho: {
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

		itens: {
			type: DataTypes.JSON,
			allowNull: false,
			defaultValue: []
		}
	},
	{
		tableName: "carrinho",

		indexes: [
			{ name: "carrinho_idUsuario_unique", unique: true, fields: ["idUsuario"] }
		]
	}
)

module.exports = Carrinho
