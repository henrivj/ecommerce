const { indicePessoal } = require("../utils/dadosPessoais")
const { SEM_SENHA, semSenha, normalizarEmail, validarSenha, lerEndereco } = require("../utils/dadosUsuario")
const { resumirSenha } = require("../utils/criptografia")
const { Op } = require("sequelize")
const conexao = require("../db/conn")
const { Usuario, Endereco } = require("../models/rel")
const ErroAplicacao = require("../utils/ErroAplicacao")
const validarCpf = require("../utils/validarCpf")

async function cadastrar({ nome, email, senha, cpf, endereco }) {
	if (!nome || !email || !senha || !cpf) {
		throw new ErroAplicacao("Preencha nome, e-mail, senha e CPF")
	}

	validarSenha(senha)

	const emailNormalizado = normalizarEmail(email)
	const cpfLimpo = validarCpf(cpf)
	if (!cpfLimpo) {
		throw new ErroAplicacao("CPF inválido")
	}

	const camposEndereco = lerEndereco(endereco)

	const existente = await Usuario.findOne({
		where: { [Op.or]: [{ emailIndice: indicePessoal("email", emailNormalizado) }, { cpfIndice: indicePessoal("cpf", cpfLimpo) }] }
	})
	if (existente) {
		const campo = existente.email === emailNormalizado ? "E-mail" : "CPF"
		throw new ErroAplicacao(`${campo} já cadastrado`, 409)
	}

	const senhaHash = await resumirSenha(senha)

	const usuario = await conexao.transaction(async (t) => {
		const criado = await Usuario.create(
			{
				nome: String(nome).trim(),
				email: emailNormalizado,
				senha: senhaHash,
				cpf: cpfLimpo,
				tipo: "user"
			},
			{ transaction: t }
		)
		await Endereco.create({ ...camposEndereco, idUsuario: criado.codUsuario, principal: true }, { transaction: t })
		return criado
	})

	return { ...semSenha(usuario), endereco: await enderecoPrincipal(usuario.codUsuario) }
}

function enderecoPrincipal(idUsuario, transacao) {
	return Endereco.findOne({ where: { idUsuario, principal: true }, transaction: transacao })
}

async function listar() {
	return Usuario.findAll({ attributes: SEM_SENHA })
}

async function buscarPorId(id) {
	const usuario = await Usuario.findByPk(id, { attributes: SEM_SENHA })
	if (!usuario) {
		throw new ErroAplicacao("Usuário não encontrado", 404)
	}
	return usuario
}

async function perfil(id) {
	const usuario = await buscarPorId(id)
	return { ...usuario.toJSON(), endereco: await enderecoPrincipal(usuario.codUsuario) }
}

async function buscarPorNome(nome) {
	const termo = String(nome ?? "").trim()
	if (!termo) throw new ErroAplicacao("Informe o nome para buscar")
	if (termo.length > 100) throw new ErroAplicacao("A busca pode ter no máximo 100 caracteres")

	const padrao = `%${termo.replace(/[\\%_]/g, "\\$&")}%`
	return Usuario.findAll({ where: { nome: { [Op.like]: padrao } }, attributes: SEM_SENHA, order: [["nome", "ASC"]] })
}

async function atualizar(id, corpo = {}, { completo = false } = {}) {
	const { nome, email, senha, endereco } = corpo

	const usuario = await Usuario.findByPk(id)
	if (!usuario) {
		throw new ErroAplicacao("Usuário não encontrado", 404)
	}

	if (completo && (nome === undefined || email === undefined || senha === undefined)) {
		throw new ErroAplicacao("No PUT envie nome, email e senha (para alterar só alguns campos, use PATCH)")
	}
	if (!completo && [nome, email, senha, endereco].every((valor) => valor === undefined)) {
		throw new ErroAplicacao("Envie pelo menos um campo para atualizar")
	}

	if (nome !== undefined) {
		if (!String(nome).trim()) throw new ErroAplicacao("O nome não pode ficar vazio")
		usuario.nome = String(nome).trim()
	}

	if (email !== undefined) {
		const emailNormalizado = normalizarEmail(email)
		if (!emailNormalizado) throw new ErroAplicacao("O e-mail não pode ficar vazio")

		if (emailNormalizado !== usuario.email) {
			const emUso = await Usuario.findOne({ where: { emailIndice: indicePessoal("email", emailNormalizado) } })
			if (emUso) throw new ErroAplicacao("E-mail já cadastrado", 409)
			usuario.email = emailNormalizado
		}
	}

	if (senha !== undefined) {
		validarSenha(senha)
		usuario.senha = await resumirSenha(senha)
	}

	const camposEndereco = endereco === undefined ? null : lerEndereco(endereco, { parcial: !completo })

	await conexao.transaction(async (t) => {
		await usuario.save({ transaction: t })

		if (camposEndereco) {
			const principal = await enderecoPrincipal(usuario.codUsuario, t)
			if (principal) {
				await principal.update(camposEndereco, { transaction: t })
			} else {
				await Endereco.create(
					{ ...lerEndereco(endereco), idUsuario: usuario.codUsuario, principal: true },
					{ transaction: t }
				)
			}
		}
	})

	return perfil(usuario.codUsuario)
}

async function excluir(id) {
	const usuario = await Usuario.findByPk(id)
	if (!usuario) {
		throw new ErroAplicacao("Usuário não encontrado", 404)
	}

	try {
		await usuario.destroy()
	} catch (erro) {
		if (erro.name === "SequelizeForeignKeyConstraintError") {
			throw new ErroAplicacao("Não é possível excluir: o usuário tem pedidos registrados", 409)
		}
		throw erro
	}
}

async function alterarTipo(id, tipo, idAdmin) {
	if (!["admin", "user"].includes(tipo)) {
		throw new ErroAplicacao("Tipo inválido. Use admin ou user")
	}
	if (Number(id) === idAdmin) {
		throw new ErroAplicacao("Você não pode alterar o seu próprio tipo", 409)
	}

	const usuario = await Usuario.findByPk(id)
	if (!usuario) {
		throw new ErroAplicacao("Usuário não encontrado", 404)
	}

	usuario.tipo = tipo
	await usuario.save()
	return buscarPorId(id)
}

module.exports = {
	alterarTipo,
	cadastrar,
	listar,
	buscarPorId,
	buscarPorNome,
	perfil,
	atualizar,
	excluir
}
