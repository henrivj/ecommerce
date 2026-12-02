import { api, exigirLogin, encerrarSessao, atualizarUsuario, mostrarAviso, iniciarNavegacao } from "./api.js"
import { mascararCpf, mascararCep, prepararCep, lerEndereco, focarPrimeiroCampoVazio } from "./formularios.js"

if (!await exigirLogin()) throw new Error("Acesso restrito")
document.querySelector("main").hidden = false

const formulario = document.querySelector("#formulario-perfil")
const campoErro = formulario.querySelector(".formulario__erro")
const estadoCep = document.querySelector("#estado-cep")

let perfil = null

prepararCep(formulario, (mensagem) => (estadoCep.textContent = mensagem))

function preencher(usuario) {
	perfil = usuario
	formulario.elements.nome.value = usuario.nome
	formulario.elements.email.value = usuario.email
	formulario.elements.cpf.value = mascararCpf(usuario.cpf)
	formulario.elements.senha.value = ""

	const endereco = usuario.endereco
	for (const nome of ["logradouro", "numero", "complemento", "bairro", "cidade", "estado"]) {
		formulario.elements[nome].value = endereco?.[nome] ?? ""
	}
	formulario.elements.cep.value = mascararCep(endereco?.cep ?? "")
}

async function carregar() {
	try {
		preencher(await api("/usuarios/perfil"))
	} catch (erro) {
		campoErro.textContent = erro.message
		if (!localStorage.getItem("token")) location.href = "./login.html?next=perfil.html"
	}
}

formulario.addEventListener("submit", async (evento) => {
	evento.preventDefault()
	campoErro.textContent = ""

	if (focarPrimeiroCampoVazio(formulario)) {
		campoErro.textContent = "Preencha todos os campos obrigatórios"
		return
	}

	const senha = formulario.elements.senha.value
	if (senha && senha.length < 6) {
		campoErro.textContent = "A nova senha precisa ter pelo menos 6 caracteres"
		return
	}

	const base = { nome: formulario.elements.nome.value.trim(), email: formulario.elements.email.value.trim(), endereco: lerEndereco(formulario) }
	const botao = formulario.querySelector('button[type="submit"]')
	botao.disabled = true

	try {

		const atualizado = senha
			? await api(`/usuarios/${perfil.codUsuario}`, { method: "PUT", body: { ...base, senha } })
			: await api(`/usuarios/${perfil.codUsuario}`, { method: "PATCH", body: base })

		atualizarUsuario({ nome: atualizado.nome, email: atualizado.email })
		preencher(atualizado)
		iniciarNavegacao()
		mostrarAviso("Perfil atualizado")
	} catch (erro) {
		campoErro.textContent = erro.message
	} finally {
		botao.disabled = false
	}
})

document.querySelector("#excluir-conta").addEventListener("click", async () => {
	if (!confirm("Excluir sua conta? Isso não pode ser desfeito.")) return

	try {
		await api(`/usuarios/${perfil.codUsuario}`, { method: "DELETE" })
		encerrarSessao()
		location.href = "./index.html"
	} catch (erro) {
		campoErro.textContent = erro.message
	}
})

carregar()
