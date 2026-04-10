// db.js
require('dotenv').config(); // carrega variáveis do .env
const { Client } = require('pg');

// Configuração do cliente usando o .env
const client = new Client({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: process.env.DB_SSL === 'true', // true ou false
});

// Conecta ao PostgreSQL
client.connect()
  .then(() => console.log('✅ Conectado ao PostgreSQL!'))
  .catch(err => console.error('❌ Erro ao conectar:', err));

module.exports = client;