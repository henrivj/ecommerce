const { DataTypes } = require("sequelize")
const { enderecoCifrado } = require("../utils/dadosPessoais")
const conexao = require("../db/conn")

const Entrega = conexao.define(
	"entrega",
	{
		codEntrega: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		idPedido: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "pedidos",
				key: "codPedido"
			},
			onDelete: "RESTRICT"
		},
		status: {
			type: DataTypes.ENUM("PREPARANDO", "EM_TRANSITO", "ENTREGUE", "CANCELADA"),
			allowNull: false,
			defaultValue: "PREPARANDO"
		},
		previsao_entrega: {
			type: DataTypes.DATEONLY,
			allowNull: true
		},
		data_envio: {
			type: DataTypes.DATE,
			allowNull: true
		},
		data_entrega: {
			type: DataTypes.DATE,
			allowNull: true
		},
		codigo_rastreio: {
			type: DataTypes.STRING(50),
			allowNull: true
		},

		...enderecoCifrado("entregas"),
	},
	{
		tableName: "entregas",

		indexes: [{ name: "entregas_idPedido_unique", unique: true, fields: ["idPedido"] }]
	}
)

module.exports = Entrega
