import express from 'express';
import crypto from 'crypto';
import UPIPayout from '../models/UPIPayout.js';
import KioskBin from '../models/KioskBin.js';
import User from '../models/User.js';
import PickupRequest from '../models/PickupRequest.js';
import { protect } from '../middleware/auth.js';

import { scanWasteWithVisionAI } from '../services/aiService.js';

const router = express.Router();

const SAMPLE_KIOSKS = [
  {
    name: 'Anna Nagar West Smart Hub #1',
    locality: 'Anna Nagar',
    address: '4th Main Road, Tower Park Gate 2, Chennai',
    lat: 13.085,
    lng: 80.2101,
    capacityPercentage: 42,
    binType: 'Multi-Recycle',
    status: 'Active',
    operatingHours: '24/7 Smart Sensor Access'
  },
  {
    name: 'Velachery Metro Eco Kiosk',
    locality: 'Velachery',
    address: '100 Feet Bypass Road, Near Railway Station',
    lat: 12.9759,
    lng: 80.2212,
    capacityPercentage: 78,
    binType: 'E-Waste',
    status: 'Active',
    operatingHours: '6:00 AM - 10:00 PM'
  },
  {
    name: 'Adyar Canal Bank Drop Station',
    locality: 'Adyar',
    address: 'LB Road Junction, Opp. Adyar Bus Depot',
    lat: 13.0012,
    lng: 80.2565,
    capacityPercentage: 15,
    binType: 'Plastic & Can',
    status: 'Active',
    operatingHours: '24/7 Smart Sensor Access'
  },
  {
    name: 'T-Nagar Shopping EcoBin',
    locality: 'T-Nagar',
    address: 'Usman Road Flyover Underpass, Chennai',
    lat: 13.0418,
    lng: 80.2341,
    capacityPercentage: 92,
    binType: 'Paper & Cardboard',
    status: 'Full',
    operatingHours: 'Cleared Daily 8 AM'
  }
];

// 1. AI Waste Image Scanner API (Gemini Vision with deterministic offline fallback)
router.post('/ai/scan-waste', protect, async (req, res) => {
  try {
    const { imageBase64, sampleCategory } = req.body;

    if (typeof imageBase64 !== 'string' || imageBase64.length < 32) {
      return res.status(400).json({ success: false, message: 'A waste image is required for scanning' });
    }
    // Guard against oversized payloads (roughly 8MB of base64 data).
    if (imageBase64.length > 11_000_000) {
      return res.status(413).json({ success: false, message: 'Image is too large. Please use a smaller photo.' });
    }

    const result = await scanWasteWithVisionAI(imageBase64, sampleCategory);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error('AI Scan Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. UPI Cashout Payout request. Points are reserved immediately; the payout is
// queued for a human/finance operator because no payment gateway is connected.
router.post('/wallet/payout-upi', protect, async (req, res) => {
  try {
    const { upiId, points } = req.body;
    const safePoints = Number(points);

    if (!upiId || typeof upiId !== 'string' || !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
      return res.status(400).json({ success: false, message: 'A valid UPI ID is required (e.g. name@bank).' });
    }
    if (!Number.isInteger(safePoints) || safePoints < 100) {
      return res.status(400).json({ success: false, message: 'Minimum 100 whole EcoPoints required for a UPI payout.' });
    }

    // Atomic balance check + deduction prevents double-spend race conditions
    const user = await User.findOneAndUpdate(
      { _id: req.user._id, points: { $gte: safePoints } },
      { $inc: { points: -safePoints } },
      { new: true, projection: { points: 1 } }
    );

    if (!user) {
      return res.status(400).json({ success: false, message: 'Insufficient EcoPoints balance.' });
    }

    const rupeesAmount = Math.floor(safePoints / 2); // 2 EcoPoints = 1 INR

    let payout;
    try {
      payout = await UPIPayout.create({
        user: req.user._id,
        upiId: upiId.trim(),
        pointsRedeemed: safePoints,
        amountInRupees: rupeesAmount,
        status: 'pending'
      });
    } catch (payoutError) {
      // Never lose the citizen's points if the queue write fails.
      await User.updateOne({ _id: req.user._id }, { $inc: { points: safePoints } });
      throw payoutError;
    }

    res.status(202).json({
      success: true,
      message: `Payout request for INR ${rupeesAmount} to ${upiId.trim()} submitted. It will be processed after review.`,
      data: payout,
      updatedPoints: user.points
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get user payout history
router.get('/wallet/payouts', protect, async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const payouts = await UPIPayout.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit);
    res.json({ success: true, data: payouts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. Smart Recycling Kiosks & Bin Locator (database backed, seeded once)
router.get('/kiosks/nearby', async (req, res) => {
  try {
    let kiosks = await KioskBin.find({}).lean();
    if (kiosks.length === 0) {
      await KioskBin.insertMany(SAMPLE_KIOSKS);
      kiosks = await KioskBin.find({}).lean();
    }
    res.json({ success: true, data: kiosks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. ESG Corporate & Apartment Analytics (computed from real recycling history)
router.get('/esg/summary', protect, async (req, res) => {
  try {
    const pickups = await PickupRequest.find({ user: req.user._id, status: 'completed' })
      .select('wasteCategory actualWeight estimatedWeight completedAt createdAt items')
      .lean();

    let totalRecycledKg = 0;
    const categoryTotals = { Plastic: 0, Paper: 0, Metal: 0, Glass: 0, Organic: 0, 'E-Waste': 0 };
    const monthlyMap = new Map();

    for (const pickup of pickups) {
      const weight = pickup.actualWeight || pickup.estimatedWeight || 0;
      totalRecycledKg += weight;

      if (pickup.items && pickup.items.length > 0) {
        for (const item of pickup.items) {
          const itemWeight = item.actualWeight || item.estimatedWeight || 0;
          if (item.category in categoryTotals) categoryTotals[item.category] += itemWeight;
        }
      } else if (pickup.wasteCategory in categoryTotals) {
        categoryTotals[pickup.wasteCategory] += weight;
      }

      const date = pickup.completedAt || pickup.createdAt;
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthlyMap.get(monthKey) || { Plastic: 0, Paper: 0, Metal: 0, Glass: 0, Organic: 0, 'E-Waste': 0 };
      if (pickup.wasteCategory in bucket) bucket[pickup.wasteCategory] += weight;
      monthlyMap.set(monthKey, bucket);
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, values]) => {
        const monthIndex = Number(key.split('-')[1]) - 1;
        return {
          month: monthNames[monthIndex],
          plastic: Math.round(values.Plastic * 10) / 10,
          paper: Math.round(values.Paper * 10) / 10,
          ewaste: Math.round(values['E-Waste'] * 10) / 10,
          metal: Math.round(values.Metal * 10) / 10,
          glass: Math.round(values.Glass * 10) / 10,
          organic: Math.round(values.Organic * 10) / 10
        };
      });

    const co2SavedKg = Math.round(totalRecycledKg * 1.8);
    const co2OffsetTons = Math.round((co2SavedKg / 1000) * 100) / 100;
    const treesSavedCount = Math.round(co2SavedKg / 20);
    const waterConservedLiters = Math.round(totalRecycledKg * 15);
    const cleanEnergyKwh = Math.round(totalRecycledKg * 2.5);
    const esgScore = Math.min(100, Math.round(40 + totalRecycledKg / 25));

    res.json({
      success: true,
      data: {
        organizationName: req.user.jurisdiction || (req.user.name ? `${req.user.name} Enterprise` : 'EcoReward Partner'),
        totalRecycledKg: Math.round(totalRecycledKg * 100) / 100,
        totalTons: Math.round((totalRecycledKg / 1000) * 100) / 100,
        co2OffsetTons,
        treesSavedCount,
        waterConservedLiters,
        cleanEnergyKwh,
        landfillDiversionRate: pickups.length > 0 ? '100%' : '0%',
        circularityIndex: `${esgScore}/100`,
        esgComplianceScore: `${esgScore}/100 (EcoReward verified)`,
        categoryTotals,
        scopeEmissions: {
          scope1Direct: '0.00 MT CO2e (Zero Landfill)',
          scope2Indirect: '0.00 MT CO2e (No grid data recorded)',
          scope3Avoided: `${co2OffsetTons} MT CO2e (Recycled Material Offset)`
        },
        monthlyData,
        sdgGoals: [
          'SDG 11: Sustainable Cities and Communities',
          'SDG 12: Responsible Consumption and Production',
          'SDG 13: Climate Action'
        ]
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. AI Driver Multi-Stop Route Optimizer (priority ordering + estimates)
router.post('/driver/optimize-route', protect, async (req, res) => {
  try {
    const { pickups } = req.body;
    if (!Array.isArray(pickups) || pickups.length === 0) {
      return res.status(400).json({ success: false, message: 'No pickups to optimize.' });
    }
    if (pickups.length > 50) {
      return res.status(400).json({ success: false, message: 'A route can contain at most 50 stops.' });
    }

    const priorityRank = { high: 0, normal: 1, low: 2 };
    const optimized = [...pickups].sort(
      (a, b) => (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1)
    );

    // Distance is estimated (pickups carry no coordinates); clearly labelled as such.
    const totalEstDistanceKm = Number((optimized.length * 1.8).toFixed(1));
    const estTimeMinutes = optimized.length * 12;
    const fuelSavedLiters = Number((optimized.length * 0.45).toFixed(2));

    res.json({
      success: true,
      data: {
        optimizedPickups: optimized,
        totalDistanceKm: totalEstDistanceKm,
        estimatedMinutes: estTimeMinutes,
        fuelSavedLiters,
        estimateNotice: 'Distances and savings are estimates based on stop count, not live GPS routing.'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 6. Locality & Area Leaderboard (aggregated from completed pickups)
router.get('/leaderboard/locality', async (req, res) => {
  try {
    const rows = await PickupRequest.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: '$pickupAddress.city',
          totalWasteKg: { $sum: { $ifNull: ['$actualWeight', '$estimatedWeight'] } },
          pickups: { $sum: 1 },
          citizens: { $addToSet: '$user' }
        }
      },
      { $sort: { totalWasteKg: -1 } },
      { $limit: 10 }
    ]);

    const tiers = ['Green Champion Zone', 'Recycling Pioneer', 'Sustainability Hub', 'Eco Active Locality'];
    const localities = rows
      .filter((row) => Boolean(row._id))
      .map((row, index) => ({
        rank: index + 1,
        name: row._id,
        city: row._id,
        totalWasteKg: Math.round(row.totalWasteKg || 0),
        co2SavedTons: Math.round(((row.totalWasteKg || 0) * 1.8 / 1000) * 10) / 10,
        activeCitizens: row.citizens?.length || 0,
        badge: tiers[Math.min(index, tiers.length - 1)]
      }));

    res.json({ success: true, data: localities });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 7. Green Impact Carbon Certificate Generator (based on real recycled weight)
router.get('/certificate/generate', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('name points').lean();

    const weightAgg = await PickupRequest.aggregate([
      { $match: { user: req.user._id, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalWeight: { $sum: { $ifNull: ['$actualWeight', '$estimatedWeight'] } }
        }
      }
    ]);

    const totalWeight = weightAgg[0]?.totalWeight || 0;
    const co2SavedKg = Math.round(totalWeight * 1.8);
    const treesEquivalent = co2SavedKg > 0 ? Math.max(1, Math.round(co2SavedKg / 20)) : 0;
    const certificateId = `ECO-CERT-${user?._id?.toString().substring(0, 8).toUpperCase() || '2026'}`;

    res.json({
      success: true,
      data: {
        certificateId,
        userName: user?.name || 'Eco Champion',
        recycledKg: Math.round(totalWeight * 100) / 100,
        co2SavedKg,
        treesEquivalent,
        issuedDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        signatureTitle: 'Chief Sustainability Officer, EcoReward',
        verificationUrl: `https://ecoreward.com/verify/${certificateId}`
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
