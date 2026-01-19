const knex = require('knex');
require('dotenv').config();

const db = knex({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || 6543),
    ssl: { rejectUnauthorized: false }
  },
  pool: { 
    min: 0, 
    max: 4,
    idleTimeoutMillis: 30000,
    acquireTimeoutMillis: 60000
  }
});

module.exports = db;