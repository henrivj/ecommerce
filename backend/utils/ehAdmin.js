const { Usuario } = require("../models/rel")

async function ehAdmin(idUsuario) {
	if (!idUsuario) return false
	const usuario = await Usuario.findByPk(idUsuario, { attributes: ["codUsuario", "tipo"] })
	return Boolean(usuario) && usuario.tipo === "admin"
}

module.exports = ehAdmin
