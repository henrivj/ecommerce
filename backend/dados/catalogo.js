const albuns = require("./albuns.json")

const categorias = {
	CDs: "Álbuns em disco compacto",
	Vinil: "Álbuns e reedições em disco de vinil",
	Instrumentos: "Violões, ukuleles, teclados e outros instrumentos",
	Camisas: "Camisetas com estampas de artistas e bandas",
	Acessórios: "Palhetas, afinadores, cabos e acessórios musicais"
}

const itens = [
	{
		nome: "Violão Fender CD-60S Natural", categoria: "Instrumentos", preco: 1599.90,
		descricao: "Violão acústico dreadnought de cordas de aço com acabamento natural.",
		imagem_principal: "https://futuremusic.com.au/cdn/shop/products/0970110021_gtr_frt_001_rr.jpg?v=1643761641",
		imagens: ["https://img.kytary.com/eshop_cz/velky_v2/na/637480670754700000/6a50e209/64820836/fender-cd-60s-wn-nat.jpg"]
	},
	{
		nome: "Ukulele Kala KA-15S Soprano", categoria: "Instrumentos", preco: 639.90,
		descricao: "Ukulele soprano de mogno com acabamento acetinado.",
		imagem_principal: "https://giggear.2dimg.com/1/2_0776031716.jpg",
		imagens: ["https://www.michenaud.com/upDATA/p/46000/45794/img1670669339-uq0KSTPR/zoom.jpg"]
	},
	{
		nome: "Teclado Yamaha PSR-E373", categoria: "Instrumentos", preco: 1699.90,
		descricao: "Teclado portátil Yamaha de 61 teclas para estudo e apresentações.",
		imagem_principal: "https://www.yamaha.com/yamahavgn/PIM/Images/PSR-E373-f-0001_fd84c916588f4fcb128741c6ef322128.jpg",
		imagens: ["https://media.guitarcenter.com/is/image/MMGS7/L99740000000000-01-2000x2000.jpg"]
	},
	{
		nome: "Camiseta Nirvana Smiley", categoria: "Camisas", genero: "Rock", preco: 99.90,
		descricao: "Camiseta preta com estampa amarela do sorriso do Nirvana.",
		imagem_principal: "https://cdn.media.amplience.net/s/hottopic/10246892_hi"
	},
	{
		nome: "Camiseta Ramones Presidential Seal", categoria: "Camisas", genero: "Punk", preco: 94.90,
		descricao: "Camiseta preta com o brasão clássico dos Ramones.",
		imagem_principal: "https://cdn.webshopapp.com/shops/219611/files/358700856/1280x1000x3/band-merchandise-the-ramones-presidential-seal-t-s.jpg"
	},
	{
		nome: "Camiseta Pink Floyd Dark Side of the Moon", categoria: "Camisas", genero: "Rock", preco: 109.90,
		descricao: "Camiseta com o prisma da capa de The Dark Side of the Moon.",
		imagem_principal: "https://a0.cdn.hhv.de/items/images/generated/970x970/00757/757532/4-pink-floyd-dark-side-of-the-moon-distressed-t-shirt-black.webp"
	},
	{
		nome: "Palhetas Dunlop Tortex Standard 0,73 mm", categoria: "Acessórios", preco: 39.90,
		descricao: "Palhetas amarelas Tortex de 0,73 mm para violão e guitarra.",
		imagem_principal: "https://media.musicarts.com/is/image/MMGS7/110040000434156-00-2000x2000.jpg"
	},
	{
		nome: "Afinador D’Addario NS Micro PW-CT-12", categoria: "Acessórios", preco: 129.90,
		descricao: "Afinador cromático compacto para encaixar no headstock do instrumento.",
		imagem_principal: "https://makeshop-multi-images.akamaized.net/kiwaya/itemimages/000000001858_LzKhzwV.jpg",
		imagens: ["https://cdn.awsli.com.br/1795/1795431/produto/82859788/micro-afinador-daddario-pw-ct-12-para-headstock-cromatico-5-g9ygo7mowm.jpg"]
	},
	{
		nome: "Cabo Ernie Ball P10 de 3 metros", categoria: "Acessórios", preco: 109.90,
		descricao: "Cabo preto para guitarra, baixo e outros instrumentos com saída P10.",
		imagem_principal: "https://cdn.awsli.com.br/1795/1795431/produto/82860909/346390c0cb.jpg"
	}
]

const edicoes = albuns.flatMap(({ titulo, artista, genero, ano, capa, destaque }, indice) => {
	const nome = `${titulo} - ${artista}`
	const album = {
		nome, categoria: "CDs", genero,
		descricao: `Álbum de ${artista}${ano ? ` com edição de ${ano}` : ""} em CD.`,
		preco: (3990 + (indice % 10) * 500) / 100,
		imagem_principal: capa,
		...(destaque ? { visualizacoes: 2400 - indice * 20, promocao: indice % 2 === 0 } : {})
	}
	if ((!destaque && indice % 4 !== 0) || nome.length > 141) return [album]
	return [album, {
		...album, nome: `${nome} (vinil)`, categoria: "Vinil",
		descricao: `Álbum de ${artista} no catálogo de vinil.`, preco: album.preco + 100,
		visualizacoes: destaque ? 1000 - indice * 15 : 20 + (indice * 7) % 900
	}]
})

const produtos = [...itens, ...edicoes].map((produto, indice) => ({
	estoque: indice > 10 && indice % 23 === 0 ? 0 : 4 + indice % 29,
	visualizacoes: 20 + (indice * 61) % 1450,
	promocao: indice % 4 === 1,
	ativo: indice < 10 || indice % 63 !== 0,
	...produto
}))

const generos = [...new Set(produtos.map(({ genero }) => genero).filter(Boolean))]

module.exports = { categorias, generos, produtos }
