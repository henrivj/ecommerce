require("dotenv").config()
const Sequelize = require("sequelize")

const url = process.env.MYSQL_URL || process.env.DATABASE_URL

let conexao
if (url) {
	conexao = new Sequelize(url, { dialect: "mysql" })
} else {
	conexao = new Sequelize(
		process.env.MYSQLDATABASE || process.env.DB_NAME,
		process.env.MYSQLUSER || process.env.DB_USER,
		process.env.MYSQLPASSWORD || process.env.DB_PASSWORD,
		{
			host: process.env.MYSQLHOST || process.env.DB_HOST,
			dialect: "mysql",
			port: Number(process.env.MYSQLPORT || process.env.DB_PORT || 3306)
		}
	)
}

module.exports = conexao
