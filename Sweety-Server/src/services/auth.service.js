const bcrypt = require('bcrypt');

const env = require('../config/env');
const { pool } = require('../config/database');
const AppError = require('../utils/app-error');
const { createAccessToken, hashTokenId } = require('../utils/token');

// Comparing against a valid hash keeps unknown-email and wrong-password timing similar.
const dummyPasswordHash = bcrypt.hash(
  'invalid-login-placeholder',
  env.bcryptRounds,
);

const invalidCredentialsError = () =>
  new AppError(
    401,
    'INVALID_CREDENTIALS',
    'Email or password is incorrect',
  );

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

const loginUser = async ({ email, password }) => {
  const result = await pool.query(
    `SELECT id, name, email, password_hash, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];
  const comparisonHash = user?.password_hash || (await dummyPasswordHash);
  const passwordMatches = await bcrypt.compare(
    password,
    comparisonHash,
  );

  if (!user || !passwordMatches) {
    throw invalidCredentialsError();
  }

  const { token, tokenId, expiresAt } = createAccessToken(user.id);

  await pool.query(
    `INSERT INTO auth_sessions (user_id, token_id_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, hashTokenId(tokenId), expiresAt],
  );

  const { password_hash: _passwordHash, ...safeUser } = user;

  return {
    user: safeUser,
    token,
    expiresAt,
  };
};

const logoutUser = async ({ sessionId, userId }) => {
  const result = await pool.query(
    `UPDATE auth_sessions
     SET revoked_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND user_id = $2
       AND revoked_at IS NULL
     RETURNING id`,
    [sessionId, userId],
  );

  if (result.rowCount !== 1) {
    throw new AppError(
      401,
      'INVALID_TOKEN',
      'Authentication token is invalid, expired, or revoked',
    );
  }
};

module.exports = { loginUser, logoutUser, registerUser };
