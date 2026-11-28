const env = require('../../config/env');
const AppError = require('../../utils/app-error');

const createAiRateLimiter = ({
  windowMs = env.ai.rateLimitWindowMs,
  maxRequests = env.ai.rateLimitMaxRequests,
  now = Date.now,
} = {}) => {
  const buckets = new Map();
  let lastCleanup = 0;

  return (req, res, next) => {
    const key = String(req.auth.user.id);
    const currentTime = now();

    if (currentTime - lastCleanup >= windowMs) {
      for (const [bucketKey, bucketValue] of buckets.entries()) {
        if (currentTime >= bucketValue.resetAt) buckets.delete(bucketKey);
      }
      lastCleanup = currentTime;
    }

    const existing = buckets.get(key);
    const bucket = !existing || currentTime >= existing.resetAt
      ? { count: 0, resetAt: currentTime + windowMs }
      : existing;

    bucket.count += 1;
    buckets.set(key, bucket);
    res.set('X-RateLimit-Limit', String(maxRequests));
    res.set('X-RateLimit-Remaining', String(Math.max(0, maxRequests - bucket.count)));

    if (bucket.count > maxRequests) {
      res.set('Retry-After', String(Math.ceil((bucket.resetAt - currentTime) / 1000)));
      return next(
        new AppError(
          429,
          'AI_RATE_LIMIT_EXCEEDED',
          'Too many AI requests. Please try again later',
        ),
      );
    }

    return next();
  };
};

module.exports = { createAiRateLimiter };
