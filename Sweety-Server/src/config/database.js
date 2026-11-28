const { Pool, types } = require('pg');

const env = require('./env');

// PostgreSQL DATE values represent calendar dates and should stay timezone-free.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.databaseSsl ? { rejectUnauthorized: true } : false,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error', error);
});

const checkDatabaseConnection = async () => {
  await pool.query('SELECT 1');
};

const closeDatabase = async () => {
  await pool.end();
};

module.exports = {
  pool,
  checkDatabaseConnection,
  closeDatabase,
};
