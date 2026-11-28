const { pool } = require('../config/database');
const { getPreviousMonthPeriod } = require('../utils/date');

const getSummaryForPeriod = async ({ userId, startDate, endDate }) => {
  const result = await pool.query(
    `SELECT
       max(glucose_value) AS highest,
       min(glucose_value) AS lowest,
       round(avg(glucose_value), 1) AS average,
       count(*) AS total
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3`,
    [userId, startDate, endDate],
  );
  const summary = result.rows[0];

  return {
    highest: summary.highest,
    lowest: summary.lowest,
    average: summary.average === null ? null : Number(summary.average),
    total: Number(summary.total),
  };
};

const getDailyReport = async ({ userId, date }) => {
  const [summaryResult, readingsResult] = await Promise.all([
    getSummaryForPeriod({ userId, startDate: date, endDate: date }),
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

  return {
    date,
    summary: summaryResult,
    readings: readingsResult.rows,
  };
};

const getMonthToDateReport = async ({ userId, date }) => {
  const startDate = `${date.slice(0, 7)}-01`;
  const summary = await getSummaryForPeriod({
    userId,
    startDate,
    endDate: date,
  });

  return {
    period: { startDate, endDate: date },
    summary,
  };
};

const getMonthlyReport = async ({ userId, date }) => {
  const period = getPreviousMonthPeriod(date);
  const summary = await getSummaryForPeriod({
    userId,
    startDate: period.startDate,
    endDate: period.endDate,
  });

  return { period, summary };
};

module.exports = {
  getDailyReport,
  getMonthlyReport,
  getMonthToDateReport,
};
