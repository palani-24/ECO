import crypto from 'crypto';

let warnedMissingJwt = false;

/**
 * Retrieve JWT signing secret from environment.
 * Avoids hardcoding static secret strings in version control.
 */
export const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 8) {
    return process.env.JWT_SECRET.trim();
  }

  if (!warnedMissingJwt) {
    warnedMissingJwt = true;
    console.warn('⚠️ [Security] JWT_SECRET is not configured in environment variables.');
  }

  if (process.env.MONGODB_URI) {
    return crypto
      .createHmac('sha256', 'ecoreward-ephemeral-session-key')
      .update(process.env.MONGODB_URI)
      .digest('hex');
  }

  if (!globalThis.__ecoDevJwtSecret) {
    globalThis.__ecoDevJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__ecoDevJwtSecret;
};
