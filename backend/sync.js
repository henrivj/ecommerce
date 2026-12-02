require("./models/rel")
const conexao = require("./db/conn")

async function sincronizarBanco() {
	try {
		require("./utils/dadosPessoais").chave("cifra")
		await conexao.sync({ force: true })
		console.log("Tabelas sincronizadas")
	} catch (erro) {
		console.error("Erro ao sincronizar tabelas:", erro)
		process.exitCode = 1
	} finally {
		await conexao.close()
	}
}

sincronizarBanco()
