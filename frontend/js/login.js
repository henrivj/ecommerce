import { api, salvarSessao, iniciarNavegacao } from "./api.js"

const formularioLogin = document.querySelector("#formulario-login")

const proximo = new URLSearchParams(location.search).get("next")
const destino = /^[\w-]+\.html(\?[\w=&.-]*)?(#[\w/-]*)?$/.test(proximo || "") ? `./${proximo}` : "./index.html"

formularioLogin.addEventListener("submit", async (evento) => {
	evento.preventDefault()

	const campoErro = formularioLogin.querySelector(".formulario__erro")
	const botao = formularioLogin.querySelector("button")
	const { email, senha } = Object.fromEntries(new FormData(formularioLogin))

	campoErro.textContent = ""
	botao.disabled = true

	try {
		salvarSessao(await api("/login", { method: "POST", body: { email, senha } }))
		location.href = destino
	} catch (erro) {
		campoErro.textContent = erro.message
		botao.disabled = false
	}
})

iniciarNavegacao()
