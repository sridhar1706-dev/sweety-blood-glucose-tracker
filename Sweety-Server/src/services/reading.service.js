const { pool } = require('../config/database');
const AppError = require('../utils/app-error');

const createReading = async ({ userId, readingDate, timeSlot, glucoseValue }) => {
  try {
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING
         id,
         reading_date,
         time_slot,
         glucose_value,
         created_at,
         updated_at`,
      [userId, readingDate, timeSlot, glucoseValue],
    );

    return result.rows[0];
  } catch (error) {
    if (
      error.code === '23505' &&
      error.constraint === 'readings_user_date_slot_unique'
    ) {
      throw new AppError(
        409,
        'DUPLICATE_READING',
        'A reading already exists for this date and time slot',
      );
    }

    if (
      error.code === '23514' &&
      error.constraint === 'readings_not_future_date'
    ) {
      throw new AppError(
        400,
        'FUTURE_READING_DATE',
        'Reading date cannot be in the future',
      );
    }

    throw error;
  }
};

module.exports = { createReading };
