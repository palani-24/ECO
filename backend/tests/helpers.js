import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const TEST_JWT_SECRET = 'integration-test-secret-with-at-least-32-characters';

/**
 * Boots an isolated in-memory MongoDB and imports the real Express app.
 * Environment variables are set before the app's modules are evaluated so the
 * production safety checks behave exactly as they do in deployment.
 */
export async function startTestEnvironment() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  process.env.ALLOW_DEMO_LOGINS = 'false';
  process.env.CORS_ORIGINS = 'http://localhost:5173';
  process.env.GEMINI_API_KEY = '';

  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  process.env.MONGODB_URI = uri;

  globalThis.__ecoMongooseCache = { conn: null, promise: null };
  await mongoose.connect(uri);

  const app = (await import('../server.js')).default;
  return { mongod, app };
}

export async function stopTestEnvironment(mongod) {
  await mongoose.disconnect();
  await mongod.stop();
}

export async function clearDatabase() {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({}))
  );
}

export async function createUser(overrides = {}) {
  const { default: User } = await import('../models/User.js');
  const password = overrides.password || 'StrongPass123!';
  return User.create({
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    password,
    role: 'user',
    points: 0,
    ...overrides,
    password
  });
}

export function makeToken(user, typ = 'access') {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, typ },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  );
}

export const authHeader = (user) => ({ Authorization: `Bearer ${makeToken(user)}` });
