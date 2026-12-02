const { DataTypes } = require("sequelize")
const { campoPessoal } = require("../utils/dadosPessoais")
const conexao = require("../db/conn")

const Usuario = conexao.define(
	"usuario",
	{
		codUsuario: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		nome: {
			type: DataTypes.STRING(150),
			allowNull: false
		},
		email: campoPessoal("usuarios", "email", false, true),
		senha: {
			type: DataTypes.STRING(255),
			allowNull: false
		},
		cpf: campoPessoal("usuarios", "cpf", false, true),
		emailIndice: { type: DataTypes.CHAR(64), allowNull: false },
		cpfIndice: { type: DataTypes.CHAR(64), allowNull: false },
		tipo: {
			type: DataTypes.ENUM("admin", "user"),
			allowNull: false,
			defaultValue: "user"
		}
	},
	{
		tableName: "usuarios",
		timestamps: false,
		defaultScope: { attributes: { exclude: ["emailIndice", "cpfIndice"] } },
		indexes: [
			{ name: "usuarios_email_indice_unique", unique: true, fields: ["emailIndice"] },
			{ name: "usuarios_cpf_indice_unique", unique: true, fields: ["cpfIndice"] }
		]
	}
)

module.exports = Usuario

