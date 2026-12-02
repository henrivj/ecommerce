const express = require("express")
const controleAutenticacao = require("../controller/auth.controller")

const roteador = express.Router()

roteador.post("/login", controleAutenticacao.login)

module.exports = roteador
