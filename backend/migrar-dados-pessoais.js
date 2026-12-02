const { DataTypes } = require("sequelize")
const conexao = require("./db/conn")
const { Usuario, Endereco, Entrega } = require("./models/rel")
const { chave, cifrar, decifrar, temCifra, indicePessoal, camposEndereco, camposUsuario } = require("./utils/dadosPessoais")

const tabelas = [
	[Usuario, camposUsuario],
	[Endereco, [...camposEndereco, "apelido"]],
	[Entrega, camposEndereco]
]

async function migrar() {
	chave("cifra")
	const esquema = conexao.getQueryInterface()
	const colunas = await esquema.describeTable("usuarios")
	const indices = await esquema.showIndex("usuarios")

	for (const campo of camposUsuario) {
		if (!colunas[campo + "Indice"]) {
			await esquema.addColumn("usuarios", campo + "Indice", { type: DataTypes.CHAR(64), allowNull: true })
		}
		const indice = "usuarios_" + campo + "_indice_unique"
		if (!indices.some((item) => item.name === indice)) {
			await esquema.addIndex("usuarios", [campo + "Indice"], { name: indice, unique: true })
		}
		const antigo = "usuarios_" + campo + "_unique"
		if (indices.some((item) => item.name === antigo)) await esquema.removeIndex("usuarios", antigo)
	}

	for (const [modelo, campos] of tabelas) {
		for (const campo of campos) {
			await esquema.changeColumn(modelo.tableName, campo, {
				type: DataTypes.TEXT, allowNull: modelo.rawAttributes[campo].allowNull
			})
		}
	}

	await conexao.transaction(async (transaction) => {
		for (const [modelo, campos] of tabelas) {
			const id = modelo.primaryKeyAttribute
			const registros = await modelo.unscoped().findAll({ attributes: [id, ...campos], raw: true, transaction })
			for (const registro of registros) {
				const alteracoes = {}
				for (const campo of campos) {
					const valor = registro[campo]
					if (valor == null) continue
					const contexto = modelo.tableName + "." + campo
					const cifrado = temCifra(valor)
					const original = cifrado ? decifrar(valor, contexto) : valor
					if (!cifrado) alteracoes[campo] = cifrar(original, contexto)
					if (modelo === Usuario) alteracoes[campo + "Indice"] = indicePessoal(campo, original)
				}
				if (Object.keys(alteracoes).length) {
					await esquema.bulkUpdate(modelo.tableName, alteracoes, { [id]: registro[id] }, { transaction })
				}
			}
		}
	})

	for (const campo of camposUsuario) {
		await esquema.changeColumn("usuarios", campo + "Indice", { type: DataTypes.CHAR(64), allowNull: false })
	}
	console.log("Migração de dados pessoais concluída")
}

migrar().catch(() => {
	console.error("Falha na migração dos dados pessoais. Verifique a chave e o esquema do banco.")
	process.exitCode = 1
}).finally(() => conexao.close())
