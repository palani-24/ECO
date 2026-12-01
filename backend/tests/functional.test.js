import assert from 'node:assert/strict';
import { describe, it, before, after, beforeEach } from 'node:test';
import request from 'supertest';

import {
  startTestEnvironment,
  stopTestEnvironment,
  clearDatabase,
  createUser,
  authHeader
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
  const { memoryCache } = await import('../middleware/cache.js');
  memoryCache.clear();
});

async function createPickup(overrides = {}) {
  const { default: PickupRequest } = await import('../models/PickupRequest.js');
  const owner = overrides.user || (await createUser());
  return PickupRequest.create({
    user: owner._id,
    wasteCategory: 'Plastic',
    estimatedWeight: 2,
    pickupDate: new Date(),
    pickupTimeSlot: 'Morning',
    pickupAddress: {
      street: '12 Main Road',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      zipCode: '641001'
    },
    status: 'completed',
    actualWeight: 2,
    completedAt: new Date(),
    ...overrides,
    user: owner._id
  });
}

async function createDriver() {
  const { default: Driver } = await import('../models/Driver.js');
  const driverUser = await createUser({ role: 'driver', name: 'Test Driver' });
  const driver = await Driver.create({
    user: driverUser._id,
    vehicleNumber: `TN01AB${Math.floor(Math.random() * 9000 + 1000)}`,
    vehicleType: 'EV Van',
    status: 'active'
  });
  return { driverUser, driver };
}

describe('atomic point flows', () => {
  it('uses server-defined reward costs and ignores client-supplied prices', async () => {
    const { default: Reward } = await import('../models/Reward.js');
    const user = await createUser({ points: 1000 });

    const res = await request(app)
      .post('/api/user/redeem')
      .set(authHeader(user))
      .send({ rewardType: 'discount', pointsCost: 1, price: 1 });

    assert.equal(res.status, 200);
    assert.equal(res.body.remainingPoints, 700, 'the server-defined 300-point cost applies');
    const rewards = await Reward.find({ user: user._id });
    assert.equal(rewards.length, 1);
    assert.equal(rewards[0].pointsRedeemed, 300);
    assert.equal(rewards[0].status, 'completed');
  });

  it('allows only one winner when two concurrent redemptions exceed the balance', async () => {
    const { default: Reward } = await import('../models/Reward.js');
    const user = await createUser({ points: 300 });

    const results = await Promise.all([
      request(app).post('/api/user/redeem').set(authHeader(user)).send({ rewardType: 'discount' }),
      request(app).post('/api/user/redeem').set(authHeader(user)).send({ rewardType: 'discount' })
    ]);

    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
    assert.equal((await Reward.countDocuments({ user: user._id })), 1);
    const { default: User } = await import('../models/User.js');
    assert.equal((await User.findById(user._id)).points, 0);
  });

  it('awards the daily spin at most once per 24-hour window under concurrency', async () => {
    const { default: User } = await import('../models/User.js');
    const { default: Transaction } = await import('../models/Transaction.js');
    const user = await createUser({ points: 0 });

    const results = await Promise.all(
      Array.from({ length: 3 }, () =>
        request(app).post('/api/user/spin').set(authHeader(user)).send({})
      )
    );

    assert.equal(results.filter((r) => r.status === 200).length, 1);
    assert.equal(results.filter((r) => r.status === 429).length, 2);
    const updated = await User.findById(user._id);
    assert.ok(updated.points >= 10 && updated.points <= 200);
    assert.equal(await Transaction.countDocuments({ user: user._id, type: 'earn' }), 1);
  });

  it('only lets the pickup owner tip, and caps the tip atomically', async () => {
    const { driver, driverUser } = await createDriver();
    const owner = await createUser({ points: 100 });
    const stranger = await createUser({ points: 500 });
    const pickup = await createPickup({ user: owner, driver: driver._id });

    const forbidden = await request(app)
      .put(`/api/user/pickups/${pickup._id}/rate`)
      .set(authHeader(stranger))
      .send({ rating: 5, tipPoints: 10 });
    assert.equal(forbidden.status, 403);

    const success = await request(app)
      .put(`/api/user/pickups/${pickup._id}/rate`)
      .set(authHeader(owner))
      .send({ rating: 4, review: 'Great service', tipPoints: 50 });
    assert.equal(success.status, 200);

    const { default: PickupRequest } = await import('../models/PickupRequest.js');
    const rated = await PickupRequest.findById(pickup._id);
    assert.equal(rated.customerRating, 4);
    assert.equal(rated.driverTipPoints, 50);

    const { default: User } = await import('../models/User.js');
    assert.equal((await User.findById(owner._id)).points, 50);
    const { default: Driver } = await import('../models/Driver.js');
    assert.equal((await Driver.findById(driver._id)).rating, 4, 'driver rating is persisted');

    const cappedOwner = await createUser({ points: 2000 });
    const cappedPickup = await createPickup({ user: cappedOwner, driver: driver._id });
    const capped = await request(app)
      .put(`/api/user/pickups/${cappedPickup._id}/rate`)
      .set(authHeader(cappedOwner))
      .send({ rating: 5, tipPoints: 5000 });
    assert.equal(capped.status, 200);
    assert.equal((await PickupRequest.findById(cappedPickup._id)).driverTipPoints, 1000);
    assert.equal((await User.findById(cappedOwner._id)).points, 1000);
    assert.ok(driverUser);
  });
});

describe('store inventory integrity', () => {
  it('never oversells stock under concurrent orders', async () => {
    const { default: EcoProduct } = await import('../models/EcoProduct.js');
    const { default: StoreOrder } = await import('../models/StoreOrder.js');
    const { default: User } = await import('../models/User.js');
    const product = await EcoProduct.create({
      name: 'Test Bottle',
      description: 'Reusable bottle',
      pointsPrice: 100,
      category: 'Upcycled Home',
      image: 'https://example.com/bottle.jpg',
      stock: 1
    });
    const user = await createUser({ points: 250 });

    const results = await Promise.all([
      request(app).post('/api/store/redeem').set(authHeader(user)).send({ productId: product._id.toString() }),
      request(app).post('/api/store/redeem').set(authHeader(user)).send({ productId: product._id.toString() })
    ]);

    assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);
    assert.equal((await EcoProduct.findById(product._id)).stock, 0);
    assert.equal(await StoreOrder.countDocuments({ user: user._id }), 1);
    assert.equal((await User.findById(user._id)).points, 150);
  });

  it('restores reserved stock when the citizen lacks points', async () => {
    const { default: EcoProduct } = await import('../models/EcoProduct.js');
    const { default: User } = await import('../models/User.js');
    const product = await EcoProduct.create({
      name: 'Test Notebook',
      description: 'Recycled notebook',
      pointsPrice: 100,
      category: 'Eco Stationery',
      image: 'https://example.com/notebook.jpg',
      stock: 2
    });
    const user = await createUser({ points: 50 });

    const res = await request(app)
      .post('/api/store/redeem')
      .set(authHeader(user))
      .send({ productId: product._id.toString(), quantity: 1 });

    assert.equal(res.status, 400);
    assert.equal((await EcoProduct.findById(product._id)).stock, 2);
    assert.equal((await User.findById(user._id)).points, 50);
  });
});

describe('UPI payout honesty', () => {
  it('queues valid requests as pending with the correct INR amount', async () => {
    const { default: UPIPayout } = await import('../models/UPIPayout.js');
    const { default: User } = await import('../models/User.js');
    const user = await createUser({ points: 500 });

    const invalid = await request(app)
      .post('/api/advanced/wallet/payout-upi')
      .set(authHeader(user))
      .send({ upiId: 'not-a-upi-id', points: 500 });
    assert.equal(invalid.status, 400);

    const res = await request(app)
      .post('/api/advanced/wallet/payout-upi')
      .set(authHeader(user))
      .send({ upiId: 'citizen@bank', points: 500 });

    assert.equal(res.status, 202);
    assert.equal(res.body.data.status, 'pending');
    assert.equal(res.body.data.amountInRupees, 250);
    assert.equal(res.body.updatedPoints, 0);
    assert.equal(await UPIPayout.countDocuments({ user: user._id }), 1);
    assert.equal((await User.findById(user._id)).points, 0);
  });

  it('prevents two concurrent payouts from spending the same points', async () => {
    const { default: UPIPayout } = await import('../models/UPIPayout.js');
    const { default: User } = await import('../models/User.js');
    const user = await createUser({ points: 300 });

    const results = await Promise.all([
      request(app)
        .post('/api/advanced/wallet/payout-upi')
        .set(authHeader(user))
        .send({ upiId: 'one@bank', points: 300 }),
      request(app)
        .post('/api/advanced/wallet/payout-upi')
        .set(authHeader(user))
        .send({ upiId: 'two@bank', points: 300 })
    ]);

    assert.deepEqual(results.map((r) => r.status).sort(), [202, 400]);
    assert.equal(await UPIPayout.countDocuments({ user: user._id }), 1);
    assert.equal((await User.findById(user._id)).points, 0);
  });
});

describe('driver pickup ownership', () => {
  it('only the assigned driver may claim or complete a pickup', async () => {
    const { assigned, stranger } = await createDriver().then(async (first) => ({
      assigned: first,
      stranger: await createDriver()
    }));
    const owner = await createUser({ points: 0 });
    const { default: PickupRequest } = await import('../models/PickupRequest.js');
    const pickup = await createPickup({ user: owner, status: 'pending', actualWeight: undefined, completedAt: undefined });
    pickup.status = 'assigned';
    pickup.driver = assigned.driver._id;
    await pickup.save();

    const wrongClaim = await request(app)
      .put(`/api/driver/pickups/${pickup._id}/accept`)
      .set(authHeader(stranger.driverUser))
      .send({});
    assert.equal(wrongClaim.status, 403);

    const rightClaim = await request(app)
      .put(`/api/driver/pickups/${pickup._id}/accept`)
      .set(authHeader(assigned.driverUser))
      .send({});
    assert.equal(rightClaim.status, 200);
    assert.equal(rightClaim.body.pointsAwarded, 70, 'two kilograms at the server rate of 35 points/kg');

    pickup.status = 'accepted';
    await pickup.save();

    const wrongComplete = await request(app)
      .put(`/api/driver/pickups/${pickup._id}/complete`)
      .set(authHeader(stranger.driverUser))
      .send({ actualWeight: 2 });
    assert.equal(wrongComplete.status, 403);
  });
});

describe('real-data reporting (no fabricated metrics)', () => {
  it('reports zero municipal statistics on an empty database', async () => {
    const municipality = await createUser({ role: 'municipality' });
    const res = await request(app)
      .get('/api/municipality/stats')
      .set(authHeader(municipality));

    assert.equal(res.status, 200);
    assert.equal(res.body.data.dataSource, 'live');
    assert.equal(res.body.data.summary.totalWeightKg, 0);
    assert.equal(res.body.data.summary.totalPickups, 0);
    assert.equal(res.body.data.summary.pickupEfficiencyPct, 0);
    assert.deepEqual(res.body.data.wardStats, []);
  });

  it('exposes an explicit empty traceability state', async () => {
    const res = await request(app).get('/api/municipality/traceability');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
    assert.match(res.body.notice, /No completed pickups/);
  });

  it('marks downstream recycling stages pending instead of inventing outcomes', async () => {
    await createPickup({ wasteCategory: 'Paper', actualWeight: 4 });
    const res = await request(app).get('/api/municipality/traceability');

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    const stages = res.body.data[0].stages;
    assert.equal(stages.length, 4);
    assert.equal(stages[0].status, 'completed');
    assert.deepEqual(stages.slice(1).map((s) => s.status), ['pending', 'pending', 'pending']);
    assert.equal(res.body.data[0].upcycledProductsCount, 0);
  });

  it('derives ESG and certificate figures only from completed pickups', async () => {
    const user = await createUser({ points: 0 });
    const empty = await request(app).get('/api/advanced/esg/summary').set(authHeader(user));
    assert.equal(empty.status, 200);
    assert.equal(empty.body.data.totalRecycledKg, 0);
    assert.deepEqual(empty.body.data.monthlyData, []);

    await createPickup({ user, wasteCategory: 'Plastic', actualWeight: 10 });

    const esg = await request(app).get('/api/advanced/esg/summary').set(authHeader(user));
    assert.equal(esg.body.data.totalRecycledKg, 10);
    assert.equal(esg.body.data.categoryTotals.Plastic, 10);
    assert.ok(esg.body.data.co2OffsetTons > 0);

    const cert = await request(app).get('/api/advanced/certificate/generate').set(authHeader(user));
    assert.equal(cert.status, 200);
    assert.equal(cert.body.data.recycledKg, 10);
    assert.equal(cert.body.data.co2SavedKg, 18);
    assert.ok(cert.body.data.certificateId.startsWith('ECO-CERT-'));
  });

  it('returns no locality rows when there are no completed pickups', async () => {
    const res = await request(app).get('/api/advanced/leaderboard/locality');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
  });
});
