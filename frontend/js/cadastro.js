import { api, salvarSessao, mostrarAviso, iniciarNavegacao } from "./api.js"
import { mascararCpf, validarCpf, prepararCep, lerEndereco, focarPrimeiroCampoVazio } from "./formularios.js"

const formulario = document.querySelector("#formulario-cadastro")
const campoErro = formulario.querySelector(".formulario__erro")
const estadoCep = document.querySelector("#estado-cep")

prepararCep(formulario, (mensagem) => (estadoCep.textContent = mensagem))

formulario.elements.cpf.addEventListener("input", () => {
	formulario.elements.cpf.value = mascararCpf(formulario.elements.cpf.value)
})

function validar() {
	if (focarPrimeiroCampoVazio(formulario)) {
		return "Preencha todos os campos obrigatórios"
	}
	if (!validarCpf(formulario.elements.cpf.value)) {
		formulario.elements.cpf.focus()
		return "CPF inválido"
	}
	if (formulario.elements.senha.value.length < 6) {
		formulario.elements.senha.focus()
		return "A senha precisa ter pelo menos 6 caracteres"
	}
	if (!/^\S+@\S+\.\S+$/.test(formulario.elements.email.value.trim())) {
		formulario.elements.email.focus()
		return "E-mail inválido"
	}
	if (!/^[A-Za-z]{2}$/.test(formulario.elements.estado.value.trim())) {
		formulario.elements.estado.focus()
		return "Informe a UF com 2 letras"
	}
	return ""
}

formulario.addEventListener("submit", async (evento) => {
	evento.preventDefault()

	campoErro.textContent = validar()
	if (campoErro.textContent) return

	const botao = formulario.querySelector('button[type="submit"]')
	botao.disabled = true

	const email = formulario.elements.email.value.trim()
	const senha = formulario.elements.senha.value

	try {
		await api("/usuarios", {
			method: "POST",
			body: {
				nome: formulario.elements.nome.value.trim(),
				email,
				senha,
				cpf: formulario.elements.cpf.value,
				endereco: lerEndereco(formulario)
			}
		})
		mostrarAviso("Conta criada")

		salvarSessao(await api("/login", { method: "POST", body: { email, senha } }))
		location.href = "./index.html"
	} catch (erro) {
		campoErro.textContent = erro.message
		botao.disabled = false
	}
})

iniciarNavegacao()
