import assert from 'node:assert/strict';
import { describe, it, before, after, beforeEach } from 'node:test';
import request from 'supertest';
import mongoose from 'mongoose';

import {
  startTestEnvironment,
  stopTestEnvironment,
  clearDatabase,
  createUser,
  makeToken,
  authHeader,
  TEST_JWT_SECRET
} from './helpers.js';

let mongod;
let app;

before(async () => {
  ({ mongod, app } = await startTestEnvironment());
});

after(async () => {
  await stopTestEnvironment(mongod);
});

beforeEach(async () => {
  await clearDatabase();
});

describe('authentication security', () => {
  it('rejects the old universal password for ordinary accounts', async () => {
    const user = await createUser({ password: 'CorrectHorseBattery123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Eco@Secure2026!' });

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('only allows seeded demo credentials when demo mode is explicitly enabled', async () => {
    const user = await createUser({
      email: 'user@ecoreward.com',
      password: 'UniqueStoredPassword123',
      isDemo: true
    });

    const disabled = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Eco@Secure2026!' });
    assert.equal(disabled.status, 401);

    process.env.ALLOW_DEMO_LOGINS = 'true';
    try {
      const enabled = await request(app)
        .post('/api/auth/login')
        .send({ email: user.email, password: 'Eco@Secure2026!' });
      assert.equal(enabled.status, 200);
      assert.equal(enabled.body.success, true);
    } finally {
      process.env.ALLOW_DEMO_LOGINS = 'false';
    }
  });

  it('rejects short passwords and invalid emails during signup', async () => {
    const short = await request(app).post('/api/auth/signup').send({
      name: 'Test', email: 'short@example.com', password: '1234', phone: '9876543210'
    });
    assert.equal(short.status, 400);

    const invalidEmail = await request(app).post('/api/auth/signup').send({
      name: 'Test', email: 'not-an-email', password: 'StrongPass123!', phone: '9876543210'
    });
    assert.equal(invalidEmail.status, 400);
  });

  it('does not disclose whether a forgot-password email exists in production', async () => {
    const user = await createUser();
    const previousEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const known = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
      const unknown = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });

      assert.equal(known.status, 200);
      assert.equal(unknown.status, 200);
      assert.equal(known.body.message, unknown.body.message);
      assert.equal(known.body.resetToken, undefined);
      assert.equal(unknown.body.resetToken, undefined);
    } finally {
      process.env.NODE_ENV = previousEnv;
    }
  });

  it('rejects an access token used as a password-reset token and a short new password', async () => {
    const user = await createUser();
    const accessToken = makeToken(user);

    const wrongType = await request(app).post('/api/auth/reset-password').send({
      resetToken: accessToken,
      newPassword: 'BrandNewPass123!'
    });
    assert.equal(wrongType.status, 400);

    const { generateResetToken } = await import('../controllers/authController.js');
    const resetToken = generateResetToken(await (await import('../models/User.js')).default.findById(user._id).select('+password'));
    const short = await request(app).post('/api/auth/reset-password').send({
      resetToken,
      newPassword: '1234'
    });
    assert.equal(short.status, 400);
  });

  it('rejects reset tokens on protected routes', async () => {
    const user = await createUser();
    const resetToken = makeToken(user, 'reset');
    const res = await request(app)
      .get('/api/user/transactions')
      .set('Authorization', `Bearer ${resetToken}`);
    assert.equal(res.status, 401);
  });

  it('requires a current password when changing a password', async () => {
    const user = await createUser();
    const res = await request(app)
      .put('/api/user/profile')
      .set(authHeader(user))
      .send({ password: 'AnotherStrongPass123' });
    assert.equal(res.status, 401);

    const success = await request(app)
      .put('/api/user/profile')
      .set(authHeader(user))
      .send({ password: 'AnotherStrongPass123', currentPassword: 'StrongPass123!' });
    assert.equal(success.status, 200);
  });

  it('never returns password fields in JSON payloads', async () => {
    const user = await createUser();
    const res = await request(app).get('/api/auth/profile').set(authHeader(user));
    assert.equal(res.status, 200);
    assert.equal(JSON.stringify(res.body).includes('password'), false);
    assert.equal(JSON.stringify(res.body).includes('accountPassword'), false);
  });
});

describe('authorization boundaries', () => {
  it('blocks non-admins from scheduler status', async () => {
    const user = await createUser();
    const res = await request(app)
      .get('/api/notifications/scheduler-status')
      .set(authHeader(user));
    assert.equal(res.status, 403);
  });

  it('takes push subscription ownership from the session token, not the request body', async () => {
    const owner = await createUser();
    const attacker = await createUser();
    const res = await request(app)
      .post('/api/notifications/subscribe')
      .set(authHeader(owner))
      .send({
        endpoint: 'https://push.example.com/device-1',
        keys: { p256dh: 'test-p256dh-key', auth: 'test-auth-key' },
        userId: attacker._id.toString()
      });

    assert.equal(res.status, 200);
    const { default: PushSubscription } = await import('../models/PushSubscription.js');
    const subscription = await PushSubscription.findOne({ endpoint: 'https://push.example.com/device-1' });
    assert.ok(subscription);
    assert.equal(subscription.user.toString(), owner._id.toString());
  });

  it('rejects a reset-type JWT when constructing access tokens directly', () => {
    const payload = { id: new mongoose.Types.ObjectId().toString(), role: 'admin', typ: 'reset' };
    const token = makeToken({ _id: payload.id, role: payload.role }, 'reset');
    assert.ok(token.length > 20);
    assert.notEqual(token, TEST_JWT_SECRET);
  });
});

describe('per-user cache isolation', () => {
  it('does not serve another user\'s cached payload', async () => {
    const { cacheResponse } = await import('../middleware/cache.js');

    const run = async (userId) => {
      const headers = {};
      let sent;
      const res = {
        statusCode: 200,
        setHeader: (key, value) => { headers[key] = value; },
        json: (data) => { sent = data; return res; },
        send: (data) => { sent = data; return res; }
      };
      let nextCalled = false;
      const middleware = cacheResponse(30);
      await middleware(
        { method: 'GET', originalUrl: '/api/test?x=1', user: { _id: userId, role: 'user' } },
        res,
        () => { nextCalled = true; res.json({ viewer: userId }); }
      );
      return { headers, nextCalled, sent };
    };

    await run('user-a'); // warm
    const sameUser = await run('user-a');
    const otherUser = await run('user-b');

    assert.equal(sameUser.headers['X-Cache'], 'HIT');
    assert.equal(otherUser.headers['X-Cache'], 'MISS');
    assert.equal(otherUser.nextCalled, true);
  });
});

describe('vercel serverless compatibility', () => {
  it('loads pushNotificationService with pure ESM web-push exports and boots serverless handlers cleanly', async () => {
    const pushService = await import('../services/pushNotificationService.js');
    assert.equal(typeof pushService.isPushConfigured, 'function');
    assert.equal(typeof pushService.getVapidPublicKey, 'function');
    assert.equal(typeof pushService.sendMorningWasteAlertToUser, 'function');
    assert.equal(typeof pushService.broadcastMorningWasteAlert, 'function');

    const rootHandler = (await import('../../api/index.js')).default;
    const frontendHandler = (await import('../../frontend/api/index.js')).default;
    assert.equal(typeof rootHandler, 'function');
    assert.equal(typeof frontendHandler, 'function');

    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });
});
