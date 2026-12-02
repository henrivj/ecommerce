const digitos = (valor) => String(valor ?? "").replace(/\D/g, "")

export function mascararCpf(valor) {
	const d = digitos(valor).slice(0, 11)
	return d
		.replace(/^(\d{3})(\d)/, "$1.$2")
		.replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
		.replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4")
}

export function mascararCep(valor) {
	return digitos(valor).slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2")
}

export function validarCpf(cpf) {
	const numeros = digitos(cpf)

	if (numeros.length !== 11) return false
	if (/^(\d)\1{10}$/.test(numeros)) return false

	const calcularDigito = (base) => {
		let soma = 0
		for (let i = 0; i < base.length; i++) {
			soma += Number(base[i]) * (base.length + 1 - i)
		}
		const resto = (soma * 10) % 11
		return resto === 10 ? 0 : resto
	}

	const digito1 = calcularDigito(numeros.slice(0, 9))
	const digito2 = calcularDigito(numeros.slice(0, 10))

	return digito1 === Number(numeros[9]) && digito2 === Number(numeros[10])
}

async function buscarCep(cep) {
	const numeros = digitos(cep)
	if (numeros.length !== 8) throw new Error("CEP inválido")

	let dados
	try {
		const resposta = await fetch(`https://viacep.com.br/ws/${numeros}/json/`)
		if (!resposta.ok) throw new Error()
		dados = await resposta.json()
	} catch {
		throw new Error("Não foi possível consultar o CEP agora. Preencha o endereço manualmente.")
	}

	if (dados.erro) throw new Error("CEP não encontrado")

	return {
		logradouro: dados.logradouro || "",
		bairro: dados.bairro || "",
		cidade: dados.localidade || "",
		estado: dados.uf || ""
	}
}

export function prepararCep(formulario, aoMudarEstado = () => {}) {
	const campoEntrada = formulario.elements.cep
	let ultimaConsulta = ""

	campoEntrada.addEventListener("input", async () => {
		campoEntrada.value = mascararCep(campoEntrada.value)
		const numeros = digitos(campoEntrada.value)
		if (numeros.length < 8) {
			ultimaConsulta = ""
			return aoMudarEstado("")
		}
		if (numeros === ultimaConsulta) return
		ultimaConsulta = numeros

		aoMudarEstado("Buscando CEP...")
		try {
			const endereco = await buscarCep(numeros)

			if (digitos(campoEntrada.value) !== numeros) return
			for (const [nome, valor] of Object.entries(endereco)) formulario.elements[nome].value = valor
			aoMudarEstado("")
			formulario.elements.numero.focus()
		} catch (erro) {
			aoMudarEstado(erro.message)
		}
	})
}

export function lerEndereco(formulario) {
	const valor = (nome) => formulario.elements[nome].value.trim()
	return {
		cep: digitos(formulario.elements.cep.value),
		logradouro: valor("logradouro"),
		numero: valor("numero"),
		complemento: valor("complemento"),
		bairro: valor("bairro"),
		cidade: valor("cidade"),
		estado: valor("estado").toUpperCase()
	}
}

export function focarPrimeiroCampoVazio(formulario) {
	const vazio = [...formulario.elements].find((campo) => campo.required && !campo.value.trim())
	vazio?.focus()
	return Boolean(vazio)
}
