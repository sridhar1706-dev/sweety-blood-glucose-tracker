const env = require('../../config/env');
const { pool } = require('../../config/database');

const getUserContext = async ({ userId, dateFrom, dateTo }) => {
  const filters = ['user_id = $1'];
  const values = [userId];

  if (dateFrom) {
    values.push(dateFrom);
    filters.push(`reading_date >= $${values.length}`);
  }

  if (dateTo) {
    values.push(dateTo);
    filters.push(`reading_date <= $${values.length}`);
  }

  values.push(env.ai.maxContextRecords);
  const result = await pool.query(
    `SELECT reading_date, time_slot, glucose_value
     FROM readings
     WHERE ${filters.join(' AND ')}
     ORDER BY reading_date DESC,
       CASE time_slot
         WHEN 'Morning (fasting)' THEN 1
         WHEN 'After breakfast' THEN 2
         WHEN 'After lunch' THEN 3
         WHEN 'After dinner' THEN 4
       END ASC
     LIMIT $${values.length}`,
    values,
  );

  return {
    readings: result.rows,
    requestedRange: { dateFrom: dateFrom || null, dateTo: dateTo || null },
    truncated: result.rowCount === env.ai.maxContextRecords,
  };
};

module.exports = { getUserContext };
