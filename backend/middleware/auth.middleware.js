const { verificarToken } = require("../utils/criptografia")
const { Usuario } = require("../models/rel")

function autenticar({ admin = false, opcional = false, proprio = false } = {}) {
	return async (requisicao, resposta, proximo) => {
		try {

			if (requisicao.bearer === undefined) {

				const [tipo, token, resto] = (requisicao.headers.authorization || "").split(" ")

				if (tipo === "Bearer" && token && !resto) {
					try {
						const dados = verificarToken(token)
						if (!Number.isInteger(dados.id)) throw new Error("payload sem id")
						requisicao.bearer = dados.id
					} catch (erro) {
						if (opcional) return proximo()
						return resposta.status(401).json({
							message: erro.name === "TokenExpiredError" ? "Sessão expirada, faça login novamente" : "Token inválido"
						})
					}
				} else if (!opcional) {
					return resposta.status(401).json({ message: "Token não enviado" })
				}
			}

			if (opcional) return proximo()

			const usuario = requisicao.usuarioAutenticado || await Usuario.findByPk(requisicao.bearer, { attributes: ["codUsuario", "tipo"] })
			if (!usuario) {
				return resposta.status(401).json({ message: "Usuário não existe mais, faça login novamente" })
			}
			requisicao.usuarioAutenticado = usuario
			const ehAdmin = usuario.tipo === "admin"

			if (admin && !ehAdmin) {
				return resposta.status(403).json({ message: "Acesso restrito a administradores" })
			}

			if (proprio && Number(requisicao.params.id) !== requisicao.bearer && !ehAdmin) {
				return resposta.status(403).json({ message: "Você não tem permissão para isso" })
			}

			proximo()
		} catch (erro) {
			console.error(erro)
			resposta.status(500).json({ message: "Erro interno no servidor" })
		}
	}
}

module.exports = autenticar
