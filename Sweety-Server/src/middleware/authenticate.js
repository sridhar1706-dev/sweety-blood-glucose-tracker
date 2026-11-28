const { pool } = require('../config/database');
const AppError = require('../utils/app-error');
const { hashTokenId, verifyAccessToken } = require('../utils/token');

const authenticationRequired = () =>
  new AppError(
    401,
    'AUTHENTICATION_REQUIRED',
    'A valid Bearer token is required',
  );

const invalidToken = () =>
  new AppError(
    401,
    'INVALID_TOKEN',
    'Authentication token is invalid, expired, or revoked',
  );

const authenticate = async (req, _res, next) => {
  const authorization = req.get('authorization');
  const [scheme, token, extra] = authorization?.split(/\s+/) || [];

  if (scheme?.toLowerCase() !== 'bearer' || !token || extra) {
    return next(authenticationRequired());
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (_error) {
    return next(invalidToken());
  }

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    typeof payload.jti !== 'string'
  ) {
    return next(invalidToken());
  }

  try {
    const result = await pool.query(
      `SELECT
         sessions.id AS session_id,
         users.id,
         users.name,
         users.email,
         users.created_at,
         users.updated_at
       FROM auth_sessions AS sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.user_id = $1
         AND sessions.token_id_hash = $2
         AND sessions.revoked_at IS NULL
         AND sessions.expires_at > CURRENT_TIMESTAMP`,
      [payload.sub, hashTokenId(payload.jti)],
    );
    const authenticated = result.rows[0];

    if (!authenticated) {
      return next(invalidToken());
    }

    const { session_id: sessionId, ...user } = authenticated;
    req.auth = { sessionId, user };
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authenticate;
