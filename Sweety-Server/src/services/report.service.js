const { pool } = require('../config/database');

const getDailyReport = async ({ userId, date }) => {
  const [summaryResult, readingsResult] = await Promise.all([
    pool.query(
      `SELECT
         max(glucose_value) AS highest,
         min(glucose_value) AS lowest,
         round(avg(glucose_value), 1) AS average,
         count(*) AS total
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, date],
    ),
    pool.query(
      `SELECT
         id,
         reading_date,
         time_slot,
         glucose_value,
         created_at,
         updated_at
       FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY CASE time_slot
         WHEN 'Morning (fasting)' THEN 1
         WHEN 'After breakfast' THEN 2
         WHEN 'After lunch' THEN 3
         WHEN 'After dinner' THEN 4
       END ASC`,
      [userId, date],
    ),
  ]);
  const summary = summaryResult.rows[0];

  return {
    date,
    summary: {
      highest: summary.highest,
      lowest: summary.lowest,
      average: summary.average === null ? null : Number(summary.average),
      total: Number(summary.total),
    },
    readings: readingsResult.rows,
  };
};

module.exports = { getDailyReport };
