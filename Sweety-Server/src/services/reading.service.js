const { pool } = require('../config/database');
const AppError = require('../utils/app-error');

const readingNotFound = () =>
  new AppError(404, 'READING_NOT_FOUND', 'Reading was not found');

const throwReadingConstraintError = (error) => {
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
};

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
    throwReadingConstraintError(error);
  }
};

const listReadings = async ({ userId, date, page, limit }) => {
  const filters = ['user_id = $1'];
  const filterValues = [userId];

  if (date) {
    filterValues.push(date);
    filters.push(`reading_date = $${filterValues.length}`);
  }

  const whereClause = filters.join(' AND ');
  const offset = (page - 1) * limit;
  const countQuery = `SELECT count(*) FROM readings WHERE ${whereClause}`;
  const listValues = [...filterValues, limit, offset];
  const readingsQuery = `
    SELECT
      id,
      reading_date,
      time_slot,
      glucose_value,
      created_at,
      updated_at
    FROM readings
    WHERE ${whereClause}
    ORDER BY
      reading_date DESC,
      CASE time_slot
        WHEN 'Morning (fasting)' THEN 1
        WHEN 'After breakfast' THEN 2
        WHEN 'After lunch' THEN 3
        WHEN 'After dinner' THEN 4
      END ASC
    LIMIT $${filterValues.length + 1}
    OFFSET $${filterValues.length + 2}`;

  const [countResult, readingsResult] = await Promise.all([
    pool.query(countQuery, filterValues),
    pool.query(readingsQuery, listValues),
  ]);
  const total = Number(countResult.rows[0].count);

  return {
    readings: readingsResult.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getReadingById = async ({ userId, readingId }) => {
  const result = await pool.query(
    `SELECT
       id,
       reading_date,
       time_slot,
       glucose_value,
       created_at,
       updated_at
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId],
  );

  if (result.rowCount === 0) {
    throw readingNotFound();
  }

  return result.rows[0];
};

const updateReading = async ({
  userId,
  readingId,
  readingDate,
  timeSlot,
  glucoseValue,
}) => {
  try {
    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $3,
           time_slot = $4,
           glucose_value = $5
       WHERE id = $1 AND user_id = $2
       RETURNING
         id,
         reading_date,
         time_slot,
         glucose_value,
         created_at,
         updated_at`,
      [readingId, userId, readingDate, timeSlot, glucoseValue],
    );

    if (result.rowCount === 0) {
      throw readingNotFound();
    }

    return result.rows[0];
  } catch (error) {
    if (error instanceof AppError) throw error;
    throwReadingConstraintError(error);
  }
};

const deleteReading = async ({ userId, readingId }) => {
  const result = await pool.query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [readingId, userId],
  );

  if (result.rowCount === 0) {
    throw readingNotFound();
  }
};

module.exports = {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
};
