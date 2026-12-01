import express from 'express';
import {
  getVapidPublicKey,
  registerPushSubscription,
  broadcastMorningWasteAlert,
  sendMorningWasteAlertToUser
} from '../services/pushNotificationService.js';
import { getMsUntilNext6AMIST } from '../services/morningScheduler.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/notifications/vapid-public-key
 * Returns VAPID public key so client PWA can subscribe
 */
router.get('/vapid-public-key', (req, res) => {
  res.json({
    success: true,
    publicKey: getVapidPublicKey()
  });
});

/**
 * POST /api/notifications/subscribe
 * Registers or updates a device Web Push subscription. The owner is taken from
 * the session token when present; a client-supplied userId is never trusted.
 */
router.post('/subscribe', optionalAuth, async (req, res) => {
  try {
    const { endpoint, keys, device } = req.body || {};
    if (!endpoint || !keys) {
      return res.status(400).json({ success: false, message: 'Missing push subscription payload' });
    }
    if (typeof endpoint !== 'string' || endpoint.length > 1000) {
      return res.status(400).json({ success: false, message: 'Invalid push endpoint' });
    }
    if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') {
      return res.status(400).json({ success: false, message: 'Invalid push subscription keys' });
    }

    const sub = await registerPushSubscription({
      endpoint,
      keys,
      userId: req.user?._id || null,
      device: typeof device === 'string' ? device.slice(0, 300) : ''
    });

    res.json({
      success: true,
      message: 'Web push notification subscription registered successfully!',
      subscriptionId: sub._id
    });
  } catch (err) {
    console.error('[Push Subscribe Error]:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/notifications/broadcast-morning
 * Admins may broadcast to every subscriber. Regular authenticated users only
 * receive a test alert on their own devices (prevents mass-notification abuse).
 */
router.post('/broadcast-morning', protect, async (req, res) => {
  try {
    const isTest = req.body?.isTest !== false;

    if (req.user.role === 'admin') {
      const result = await broadcastMorningWasteAlert({ isTest });
      return res.json(result);
    }

    const result = await sendMorningWasteAlertToUser(req.user._id, { isTest });
    return res.json(result);
  } catch (err) {
    console.error('[Broadcast Morning Error]:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/notifications/scheduler-status
 * Check next 6:00 AM IST alarm status
 */
router.get('/scheduler-status', protect, authorize('admin'), (req, res) => {
  const { diffMs, targetDateIST } = getMsUntilNext6AMIST();
  res.json({
    success: true,
    nextRunIST: targetDateIST,
    hoursRemaining: (diffMs / 3600000).toFixed(2),
    timestamp: new Date()
  });
});

export default router;
