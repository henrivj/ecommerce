const { DataTypes } = require("sequelize")
const conexao = require("../db/conn")

const Genero = conexao.define(
	"genero",
	{
		codGenero: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		nome: {
			type: DataTypes.STRING(100),
			allowNull: false
		}
	},
	{
		tableName: "generos",
		timestamps: false,
		indexes: [{ name: "generos_nome_unique", unique: true, fields: ["nome"] }]
	}
)

module.exports = Genero
