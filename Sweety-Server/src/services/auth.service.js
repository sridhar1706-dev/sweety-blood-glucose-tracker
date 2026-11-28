const bcrypt = require('bcrypt');

const env = require('../config/env');
const { pool } = require('../config/database');
const AppError = require('../utils/app-error');

const registerUser = async ({ name, email, password }) => {
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at, updated_at`,
      [name, email, passwordHash],
    );

    return result.rows[0];
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_key') {
      throw new AppError(
        409,
        'EMAIL_ALREADY_EXISTS',
        'An account with this email already exists',
      );
    }

    throw error;
  }
};

module.exports = { registerUser };
