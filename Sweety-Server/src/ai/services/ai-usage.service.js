const env = require('../../config/env');
const { pool } = require('../../config/database');
const AppError = require('../../utils/app-error');

const reserveDailyRequest = async ({ userId, feature, provider }) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1)', [userId]);
    const countResult = await client.query(
      `SELECT count(*)
       FROM ai_usage_events
       WHERE user_id = $1 AND created_at >= CURRENT_DATE`,
      [userId],
    );

    if (Number(countResult.rows[0].count) >= env.ai.maxDailyRequestsPerUser) {
      throw new AppError(
        429,
        'AI_DAILY_LIMIT_EXCEEDED',
        'The daily AI request limit has been reached',
      );
    }

    const result = await client.query(
      `INSERT INTO ai_usage_events (user_id, feature, provider)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [userId, feature, provider],
    );
    await client.query('COMMIT');
    return result.rows[0].id;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const completeRequest = async ({ usageId, outcome }) => {
  await pool.query(
    'UPDATE ai_usage_events SET outcome = $2 WHERE id = $1',
    [usageId, outcome],
  );
};

module.exports = { completeRequest, reserveDailyRequest };
