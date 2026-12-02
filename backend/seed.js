const { indicePessoal } = require("./utils/dadosPessoais")
const conexao = require("./db/conn")
const { Categoria, Genero, Produto, ImagemProduto, Cupom, Usuario, Endereco } = require("./models/rel")
const { registrarMovimentacao } = require("./utils/estoque")
const { resumirSenha } = require("./utils/criptografia")
const { categorias, generos, produtos } = require("./dados/catalogo")
const carregarDemonstracao = require("./dados/demonstracao")

const cupons = [
	{ codigo: "BEMVINDO10", desconto: 10, validade: "2029-12-31T23:59:59", usos: 500 },
	{ codigo: "REWIND15", desconto: 15, validade: "2029-12-31T23:59:59", usos: 200 },
	{ codigo: "COLECAO20", desconto: 20, validade: "2029-12-31T23:59:59", usos: 75 },
	{ codigo: "EXPIRADO15", desconto: 15, validade: "2025-01-31T23:59:59", usos: 10 },
	{ codigo: "INATIVO25", desconto: 25, validade: "2029-12-31T23:59:59", usos: 10, ativo: false },
	{ codigo: "ESGOTADO10", desconto: 10, validade: "2029-12-31T23:59:59", usos: 0 }
]

async function cadastrarAdministrador(transacao) {
	const senha = process.env.SENHA_ADMIN_INICIAL
	const email = "admin@rewind.com"
	if (!senha || await Usuario.findOne({ where: { emailIndice: indicePessoal("email", email) }, transaction: transacao })) return
	const administrador = await Usuario.create({
		nome: "Admin Rewind", email, senha: await resumirSenha(senha), cpf: "52998224725", tipo: "admin"
	}, { transaction: transacao })
	await Endereco.create({
		idUsuario: administrador.codUsuario, principal: true, cep: "01001000",
		logradouro: "Praça da Sé", numero: "100", bairro: "Sé", cidade: "São Paulo", estado: "SP"
	}, { transaction: transacao })
}

async function popularBanco() {
	await conexao.transaction(async (transacao) => {
		const idPorCategoria = {}
		for (const [nome, descricao] of Object.entries(categorias)) {
			const [categoria] = await Categoria.findOrCreate({
				where: { nome }, defaults: { descricao }, transaction: transacao
			})
			idPorCategoria[nome] = categoria.codCategoria
		}

		const idPorGenero = {}
		for (const nome of generos) {
			const [genero] = await Genero.findOrCreate({ where: { nome }, transaction: transacao })
			idPorGenero[nome] = genero.codGenero
		}

		const catalogo = []
		let produtosCriados = 0
		for (const { categoria, genero, imagens = [], ...dados } of produtos) {
			const [produto, criado] = await Produto.findOrCreate({
				where: { nome: dados.nome },
				defaults: { ...dados, idCategoria: idPorCategoria[categoria], idGenero: idPorGenero[genero] || null },
				transaction: transacao
			})
			if (criado) {
				produtosCriados++
				await registrarMovimentacao(produto, produto.estoque, "CADASTRO", transacao)
			}
			if (produto.imagem_principal.startsWith("https://picsum.photos/seed/")) {
				await produto.update({ imagem_principal: dados.imagem_principal }, { transaction: transacao })
			}
			for (const url_imagem of imagens) {
				await ImagemProduto.findOrCreate({ where: { idProduto: produto.codProduto, url_imagem }, transaction: transacao })
			}
			catalogo.push(produto)
		}

		let cupomDemonstracao
		for (const dados of cupons) {
			const [cupom] = await Cupom.findOrCreate({
				where: { codigo: dados.codigo },
				defaults: { ...dados, validade: new Date(dados.validade) },
				transaction: transacao
			})
			if (dados.codigo === "COLECAO20") cupomDemonstracao = cupom
		}

		await cadastrarAdministrador(transacao)
		const demonstracao = await carregarDemonstracao(catalogo, cupomDemonstracao, transacao)
		console.log("Carga inicial concluída.", { produtosNoCatalogo: catalogo.length, produtosCriados, ...demonstracao })
	})
}

popularBanco()
	.catch((erro) => {
		console.error("Erro ao executar a carga inicial:", erro)
		process.exitCode = 1
	})
	.finally(() => conexao.close())
