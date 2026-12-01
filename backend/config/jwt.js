import crypto from 'crypto';

let warnedWeakSecret = false;

const isProduction = () => process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

/**
 * Retrieve the JWT signing secret from the environment.
 *
 * Security notes:
 * - Never derives the signing key from another secret (e.g. MONGODB_URI).
 * - Fails closed in production when no secret is configured.
 * - In development only, falls back to an ephemeral in-process secret so the
 *   app can boot without leaking a predictable, reusable key.
 */
export const getJwtSecret = () => {
  const secret = String(process.env.JWT_SECRET || '').trim();

  if (secret.length >= 8) {
    if (secret.length < 32 && !warnedWeakSecret) {
      warnedWeakSecret = true;
      console.warn(
        '[Security] JWT_SECRET is shorter than 32 characters. Use a long random value (e.g. `openssl rand -hex 32`).'
      );
    }
    return secret;
  }

  if (isProduction()) {
    throw new Error(
      'JWT_SECRET is not configured. Refusing to sign or verify tokens in production without an explicit secret.'
    );
  }

  if (!warnedWeakSecret) {
    warnedWeakSecret = true;
    console.warn('[Security] JWT_SECRET is not configured; using an ephemeral development secret.');
  }

  if (!globalThis.__ecoDevJwtSecret) {
    globalThis.__ecoDevJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__ecoDevJwtSecret;
};

export default getJwtSecret;
