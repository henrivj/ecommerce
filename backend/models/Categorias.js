const { DataTypes } = require("sequelize")
const conexao = require("../db/conn")

const Categoria = conexao.define(
	"categoria",
	{
		codCategoria: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		nome: {
			type: DataTypes.STRING(100),
			allowNull: false
		},
		descricao: {
			type: DataTypes.TEXT,
			allowNull: false
		}
	},
	{
		tableName: "categorias",
		timestamps: false
	}
)

module.exports = Categoria
