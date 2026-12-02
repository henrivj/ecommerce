const { DataTypes } = require("sequelize")
const { enderecoCifrado, campoPessoal } = require("../utils/dadosPessoais")
const conexao = require("../db/conn")

const Endereco = conexao.define(
	"endereco",
	{
		codEndereco: {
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

		apelido: campoPessoal("enderecos", "apelido", true),



		...enderecoCifrado("enderecos"),
		principal: {
			type: DataTypes.BOOLEAN,
			allowNull: false,
			defaultValue: false
		}
	},
	{
		tableName: "enderecos",
		timestamps: false,
		indexes: [{ name: "enderecos_idUsuario", fields: ["idUsuario"] }]
	}
)

module.exports = Endereco
