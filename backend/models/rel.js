const Usuario = require("./Usuario")
const Categoria = require("./Categorias")
const Produto = require("./Produto")
const ImagemProduto = require("./ImagensProduto")
const Pedido = require("./Pedidos")
const ItemPedido = require("./ItemPedidos")
const Carrinho = require("./Carrinho")
const Genero = require("./Generos")
const Avaliacao = require("./Avaliacoes")
const Favorito = require("./Favoritos")
const Cupom = require("./Cupons")
const Endereco = require("./Enderecos")
const Entrega = require("./Entregas")

Usuario.hasMany(Endereco, {
	foreignKey: "idUsuario",
	as: "enderecos",
	onDelete: "CASCADE"
})

Endereco.belongsTo(Usuario, {
	foreignKey: "idUsuario",
	as: "usuario",
	onDelete: "CASCADE"
})

Categoria.hasMany(Produto, {
	foreignKey: "idCategoria",
	as: "produtos"
})

Produto.belongsTo(Categoria, {
	foreignKey: "idCategoria",
	as: "categoria"
})

Produto.hasMany(ImagemProduto, {
	foreignKey: "idProduto",
	as: "imagens"
})

ImagemProduto.belongsTo(Produto, {
	foreignKey: "idProduto",
	as: "produto"
})

Usuario.hasMany(Pedido, {
	foreignKey: "idUsuario",
	as: "pedidos"
})

Pedido.belongsTo(Usuario, {
	foreignKey: "idUsuario",
	as: "usuario"
})

Pedido.hasMany(ItemPedido, {
	foreignKey: "idPedido",
	as: "itens"
})

ItemPedido.belongsTo(Pedido, {
	foreignKey: "idPedido",
	as: "pedido"
})

Pedido.hasOne(Entrega, {
	foreignKey: "idPedido",
	as: "entrega"
})

Entrega.belongsTo(Pedido, {
	foreignKey: "idPedido",
	as: "pedido"
})

Produto.hasMany(ItemPedido, {
	foreignKey: "idProduto",
	as: "itensPedido"
})

ItemPedido.belongsTo(Produto, {
	foreignKey: "idProduto",
	as: "produto"
})

Pedido.belongsToMany(Produto, {
	through: ItemPedido,
	foreignKey: "idPedido",
	otherKey: "idProduto",
	as: "produtos"
})

Produto.belongsToMany(Pedido, {
	through: ItemPedido,
	foreignKey: "idProduto",
	otherKey: "idPedido",
	as: "pedidos"
})

Usuario.hasOne(Carrinho, {
	foreignKey: "idUsuario",
	as: "carrinho"
})

Carrinho.belongsTo(Usuario, {
	foreignKey: "idUsuario",
	as: "usuario"
})

Usuario.hasMany(Favorito, {
	foreignKey: "idUsuario",
	as: "favoritos"
})

Favorito.belongsTo(Usuario, {
	foreignKey: "idUsuario",
	as: "usuario"
})

Produto.hasMany(Favorito, {
	foreignKey: "idProduto",
	as: "favoritos"
})

Favorito.belongsTo(Produto, {
	foreignKey: "idProduto",
	as: "produto"
})

Usuario.belongsToMany(Produto, {
	through: Favorito,
	foreignKey: "idUsuario",
	otherKey: "idProduto",
	as: "produtosFavoritos"
})

Produto.belongsToMany(Usuario, {
	through: Favorito,
	foreignKey: "idProduto",
	otherKey: "idUsuario",
	as: "usuariosFavoritaram"
})

Genero.hasMany(Produto, {
	foreignKey: "idGenero",
	as: "produtos"
})

Produto.belongsTo(Genero, {
	foreignKey: "idGenero",
	as: "genero"
})

Usuario.hasMany(Avaliacao, {
	foreignKey: "idUsuario",
	as: "avaliacoes"
})

Avaliacao.belongsTo(Usuario, {
	foreignKey: "idUsuario",
	as: "usuario"
})

Produto.hasMany(Avaliacao, {
	foreignKey: "idProduto",
	as: "avaliacoes"
})

Avaliacao.belongsTo(Produto, {
	foreignKey: "idProduto",
	as: "produto"
})

const Estoque = require("./Estoque")
Produto.hasMany(Estoque, { foreignKey: "idProduto", as: "movimentacoesEstoque", onDelete: "CASCADE" })
Estoque.belongsTo(Produto, { foreignKey: "idProduto", as: "produto", onDelete: "CASCADE" })

module.exports = {
	Estoque,
	Usuario,
	Categoria,
	Produto,
	ImagemProduto,
	Pedido,
	ItemPedido,
	Carrinho,
	Genero,
	Avaliacao,
	Favorito,
	Cupom,
	Endereco,
	Entrega
}
