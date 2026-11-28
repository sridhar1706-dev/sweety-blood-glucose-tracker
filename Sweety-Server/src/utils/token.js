const { createHash, randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');

const env = require('../config/env');

const TOKEN_ISSUER = 'sweety-api';
const TOKEN_AUDIENCE = 'sweety-client';

const hashTokenId = (tokenId) =>
  createHash('sha256').update(tokenId).digest('hex');

const createAccessToken = (userId) => {
  const tokenId = randomUUID();
  const token = jwt.sign({}, env.jwtSecret, {
    algorithm: 'HS256',
    audience: TOKEN_AUDIENCE,
    expiresIn: env.jwtExpiresIn,
    issuer: TOKEN_ISSUER,
    jwtid: tokenId,
    subject: String(userId),
  });
  const payload = jwt.decode(token);

  return {
    token,
    tokenId,
    expiresAt: new Date(payload.exp * 1000),
  };
};

const verifyAccessToken = (token) =>
  jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    audience: TOKEN_AUDIENCE,
    issuer: TOKEN_ISSUER,
  });

module.exports = {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
  createAccessToken,
  hashTokenId,
  verifyAccessToken,
};
