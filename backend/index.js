require("dotenv").config({
	path: require("node:path").join(__dirname, ".env")
})

const express = require("express")
const cors = require("cors")
const conexao = require("./db/conn")
const aplicacao = express()

const rotasAutenticacao = require("./routes/auth.routes")
const rotasCategoria = require("./routes/categoria.routes")
const rotasUsuario = require("./routes/usuario.routes")
const rotasProduto = require("./routes/produto.routes")
const rotasFavorito = require("./routes/favorito.routes")
const rotasCarrinho = require("./routes/carrinho.routes")
const rotasCupom = require("./routes/cupom.routes")
const rotasPedido = require("./routes/pedido.routes")
const rotasEndereco = require("./routes/endereco.routes")
const rotasGenero = require("./routes/genero.routes")
const rotasAvaliacao = require("./routes/avaliacao.routes")
const rotasEntrega = require("./routes/entrega.routes")

aplicacao.use(express.urlencoded({ extended: true }))
aplicacao.use(express.json())

const origens = (process.env.CORS_ORIGIN || "")
	.split(",")
	.map((o) => o.trim())
	.filter(Boolean)
aplicacao.use(cors(origens.length ? { origin: origens } : undefined))

aplicacao.get("/", (requisicao, resposta) => {
	resposta.status(200).json({ message: "API Rewind funcionando" })
})

aplicacao.use("/", rotasAutenticacao)
aplicacao.use("/usuarios", rotasUsuario)
aplicacao.use("/categorias", rotasCategoria)
aplicacao.use("/produtos", rotasProduto)
aplicacao.use("/favoritos", rotasFavorito)
aplicacao.use("/carrinho", rotasCarrinho)
aplicacao.use("/cupons", rotasCupom)
aplicacao.use("/pedidos", rotasPedido)
aplicacao.use("/enderecos", rotasEndereco)
aplicacao.use("/generos", rotasGenero)
aplicacao.use("/avaliacoes", rotasAvaliacao)
aplicacao.use("/entregas", rotasEntrega)
aplicacao.use("/estoque", require("./routes/estoque.routes"))
aplicacao.use("/relatorios", require("./routes/relatorio.routes"))

aplicacao.use((requisicao, resposta) => {
	resposta.status(404).json({ message: "Rota não encontrada" })
})

const PORT = process.env.PORT || 3000
require("./utils/dadosPessoais").chave("cifra")

conexao
	.authenticate()
	.then(() => {
		aplicacao.listen(PORT, () => {
			console.log(`Servidor rodando em http://localhost:${PORT}`)
		})
	})
	.catch((erro) => {
		console.error("Erro ao conectar no banco:", erro.message)
	})
