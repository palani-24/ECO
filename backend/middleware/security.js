import rateLimit from 'express-rate-limit';

/**
 * Recursively remove MongoDB operator keys ($..., a.b) to prevent NoSQL injection
 */
const stripDangerousKeys = (value) => {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      stripDangerousKeys(value[i]);
    }
    return value;
  }

  if (value && typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        stripDangerousKeys(value[key]);
      }
    }
  }
  return value;
};

export const sanitizeNoSQL = (req, res, next) => {
  if (req.body && typeof req.body === 'object') stripDangerousKeys(req.body);
  if (req.query && typeof req.query === 'object') stripDangerousKeys(req.query);
  if (req.params && typeof req.params === 'object') stripDangerousKeys(req.params);
  next();
};

/**
 * Strict rate limiter for authentication endpoints to protect against brute force
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.'
  }
});

/**
 * Stricter limiter for the public AI chat endpoint to prevent API-cost abuse
 */
export const aiChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI assistant messages. Please wait a few minutes and try again.'
  }
});

/**
 * Escape user-supplied search strings before building RegExp queries
 */
export const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
