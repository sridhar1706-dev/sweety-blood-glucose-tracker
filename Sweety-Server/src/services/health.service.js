const { pool } = require('../config/database');

const getHealth = async () => {
  const result = await pool.query('SELECT CURRENT_TIMESTAMP AS checked_at');

  return {
    status: 'ok',
    service: 'sweety-api',
    database: 'connected',
    checkedAt: result.rows[0].checked_at,
    uptimeSeconds: Math.floor(process.uptime()),
  };
};

module.exports = { getHealth };
