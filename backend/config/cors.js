/**
 * Centralised CORS / origin policy shared by Express and Socket.IO.
 *
 * Set CORS_ORIGINS (comma separated) in the environment to whitelist
 * additional frontends. Requests without an Origin header (server-to-server,
 * curl, health checks) are always allowed.
 */
const DEFAULT_ORIGINS = [
  'https://eco-liart-eta.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173'
];

export const getAllowedOrigins = () => {
  const raw = String(process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '').trim();
  const fromEnv = raw.split(',').map((value) => value.trim()).filter(Boolean);
  return fromEnv.length > 0 ? fromEnv : DEFAULT_ORIGINS;
};

export const isOriginAllowed = (origin) => {
  if (!origin) return true;

  const allowed = getAllowedOrigins();
  if (allowed.includes('*')) return true;
  if (allowed.includes(origin)) return true;

  try {
    const { hostname } = new URL(origin);
    return hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return false;
  }
};

export const corsOriginCallback = (origin, callback) => {
  if (isOriginAllowed(origin)) return callback(null, true);
  return callback(new Error('Not allowed by CORS'));
};

export default { getAllowedOrigins, isOriginAllowed, corsOriginCallback };
