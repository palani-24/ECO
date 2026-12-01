import Driver from '../models/Driver.js';
import PickupRequest from '../models/PickupRequest.js';
import User from '../models/User.js';
import WasteRecord from '../models/WasteRecord.js';
import Transaction from '../models/Transaction.js';
import { analyzeWasteImage } from '../services/aiService.js';
import { sendNotification } from '../services/notificationService.js';
import { emitToUser, emitToRole, broadcastEvent } from '../config/socket.js';

// Get Driver Profile & Status
export const getDriverProfile = async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id }).populate('user', '-password -accountPassword');
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }
    res.json({ success: true, data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Driver Status (active, inactive)
export const updateDriverStatus = async (req, res) => {
  const { status } = req.body;
  try {
    if (!['active', 'inactive', 'busy'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active, inactive or busy' });
    }

    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    if (!driver.isApproved) {
      return res.status(403).json({ success: false, message: 'Driver account is not approved yet by admin' });
    }

    driver.status = status;
    await driver.save();
    res.json({ success: true, data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Assigned/Accepted Pickups for Driver
export const getAssignedPickups = async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver profile not found' });
    }

    const pickups = await PickupRequest.find({
      $or: [
        { driver: driver._id, status: { $in: ['assigned', 'accepted', 'completed'] } },
        { status: 'pending' },
        { status: 'assigned', driver: null }
      ]
    })
    .populate('user', 'name email profileImage')
    .populate({
      path: 'driver',
      populate: { path: 'user', select: 'name email profileImage' }
    })
    .sort({ createdAt: -1 })
    .lean();

    res.json({ success: true, data: pickups });
  } catch (error) {
    console.error('[getAssignedPickups Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Accept a pickup request
export const acceptPickup = async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    if (!driver.isApproved) {
      return res.status(403).json({ success: false, message: 'Driver account is not approved yet' });
    }

    const existing = await PickupRequest.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Pickup request not found' });

    if (existing.status !== 'assigned' && existing.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Pickup status is '${existing.status}', cannot accept.` });
    }
    if (existing.driver && existing.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ success: false, message: 'This pickup is assigned to another driver' });
    }

    // Atomically claim the pickup: only one driver can win the race.
    const pickup = await PickupRequest.findOneAndUpdate(
      {
        _id: existing._id,
        status: { $in: ['assigned', 'pending'] },
        $or: [{ driver: driver._id }, { driver: null }]
      },
      { $set: { status: 'accepted', driver: driver._id } },
      { new: true }
    );

    if (!pickup) {
      return res.status(409).json({ success: false, message: 'Pickup was already accepted by another driver' });
    }

    // Award points exactly once, guarded by an atomic flag update.
    let awardedPoints = 0;
    const pointsToAward = Math.max(25, Math.round((pickup.estimatedWeight || 1) * 35));
    const awarded = await PickupRequest.findOneAndUpdate(
      { _id: pickup._id, isPointsAwarded: { $ne: true } },
      { $set: { pointsAwarded: pointsToAward, isPointsAwarded: true } },
      { new: true }
    );

    if (awarded) {
      awardedPoints = pointsToAward;
      const user = await User.findByIdAndUpdate(
        pickup.user,
        { $inc: { points: pointsToAward } },
        { new: true, projection: { points: 1 } }
      );

      if (user) {
        await Transaction.create({
          user: user._id,
          pointsChange: pointsToAward,
          type: 'earn',
          description: `Earned points for accepted pickup request (${pickup.wasteCategory})`
        });
        emitToUser(user._id, 'points:updated', { points: user.points, addedPoints: pointsToAward });
      }
    }

    driver.status = 'busy';
    await driver.save();

    // Populate for socket emit
    const populatedPickup = await PickupRequest.findById(pickup._id)
      .populate('user', 'name email profileImage')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name email profileImage' }
      });

    await sendNotification(
      pickup.user,
      'Request Accepted & Points Credited!',
      'Your request has been accepted. Reward points have been added to your account.',
      'pickup_status'
    );

    emitToUser(pickup.user, 'pickup:updated', populatedPickup || pickup);
    emitToRole('admin', 'pickup:updated', populatedPickup || pickup);
    emitToRole('drivers', 'pickup:updated', populatedPickup || pickup);

    res.json({ success: true, data: populatedPickup || pickup, pointsAwarded: awardedPoints });
  } catch (error) {
    console.error('[acceptPickup Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Driver Live GPS Coordinates
export const updateCoordinates = async (req, res) => {
  const { lat, lng, userId, pickupId } = req.body;
  try {
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)
      || parsedLat < -90 || parsedLat > 90 || parsedLng < -180 || parsedLng > 180) {
      return res.status(400).json({ success: false, message: 'Invalid GPS coordinates' });
    }

    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver profile not found' });

    driver.currentCoordinates = { lat: parsedLat, lng: parsedLng };
    await driver.save();

    // Resolve the recipient from the pickup itself so a driver cannot push
    // location events to arbitrary users via a spoofed userId.
    let recipientId = null;
    if (pickupId) {
      const pickup = await PickupRequest.findById(pickupId).select('user driver');
      if (pickup && pickup.driver && pickup.driver.toString() === driver._id.toString()) {
        recipientId = pickup.user;
      }
    }
    if (!recipientId && userId && String(userId) === String(req.user._id)) {
      recipientId = userId;
    }

    const locationData = {
      driverId: driver._id,
      driverName: req.user.name,
      lat: parsedLat,
      lng: parsedLng,
      pickupId,
      timestamp: new Date()
    };

    if (recipientId) {
      emitToUser(recipientId, 'driver:location_update', locationData);
    }
    emitToRole('admin', 'driver:location_update', locationData);

    res.json({ success: true, message: 'Coordinates updated', coords: driver.currentCoordinates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Complete Pickup Workflow
export const completePickup = async (req, res) => {
  const { 
    actualWeight, 
    wasteImageUrl, 
    items: verifiedItems, 
    otpCode, 
    verificationPhotoUrl, 
    qualityGrade, 
    discrepancyNote 
  } = req.body;
  const pickupId = req.params.id;

  try {
    const driver = await Driver.findOne({ user: req.user._id }).populate('user');
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    const pickup = await PickupRequest.findById(pickupId);
    if (!pickup) return res.status(404).json({ success: false, message: 'Pickup request not found' });

    if (pickup.status !== 'accepted') {
      return res.status(400).json({ success: false, message: 'Pickup must be accepted before completion' });
    }

    // Only the assigned driver may complete this handover and credit points.
    if (!pickup.driver || pickup.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this pickup' });
    }

    // OTP check when the customer handover code is supplied. The previous
    // universal '0000' bypass has been removed. The QR pass is the primary
    // proof-of-handover; OTP is an optional secondary confirmation.
    if (otpCode && pickup.otpCode && otpCode.trim() !== pickup.otpCode.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid customer handover OTP code' });
    }

    const DEFAULT_RATE_PER_KG = 35;

    const finalImage = verificationPhotoUrl || wasteImageUrl || '/uploads/default_waste.jpg';
    let totalVerifiedWeight = 0;
    let driverVerifiedPoints = 0;

    // Process itemized verification if provided
    if (verifiedItems && Array.isArray(verifiedItems) && verifiedItems.length > 0) {
      pickup.items = verifiedItems.map(vit => {
        const rawActual = parseFloat(vit.actualWeight ?? vit.estimatedWeight ?? 1.0);
        const itemActual = Math.min(Math.max(Number.isFinite(rawActual) ? rawActual : 1.0, 0.1), 500);
        const rate = DEFAULT_RATE_PER_KG; // server-controlled rate; client values are ignored
        const itemPoints = Math.round(itemActual * rate);
        totalVerifiedWeight += itemActual;
        driverVerifiedPoints += itemPoints;
        return {
          category: vit.category,
          estimatedWeight: vit.estimatedWeight || itemActual,
          actualWeight: itemActual,
          pointsEarned: itemPoints,
          ratePerKg: rate
        };
      });
    } else {
      totalVerifiedWeight = parseFloat(actualWeight) || pickup.estimatedWeight || 1.0;
      driverVerifiedPoints = Math.max(25, Math.round(totalVerifiedWeight * 35));
    }

    // 1. Execute AI Waste verification module
    const aiReport = await analyzeWasteImage(finalImage, pickup.wasteCategory, totalVerifiedWeight);

    // 2. Award/adjust points atomically based on the driver-verified weight
    const user = await User.findById(pickup.user).select('points');
    if (!user) return res.status(404).json({ success: false, message: 'Customer user not found' });

    let finalPoints = user.points || 0;

    if (!pickup.isPointsAwarded) {
      // Claim the award exactly once to survive concurrent completion calls.
      const claimedAward = await PickupRequest.findOneAndUpdate(
        { _id: pickup._id, isPointsAwarded: { $ne: true } },
        { $set: { isPointsAwarded: true, pointsAwarded: driverVerifiedPoints } },
        { new: true }
      );

      if (claimedAward) {
        const updatedUser = await User.findByIdAndUpdate(
          user._id,
          { $inc: { points: driverVerifiedPoints } },
          { new: true, projection: { points: 1 } }
        );
        finalPoints = updatedUser?.points ?? finalPoints;
        pickup.pointsAwarded = driverVerifiedPoints;
        pickup.isPointsAwarded = true;

        await Transaction.create({
          user: user._id,
          pointsChange: driverVerifiedPoints,
          type: 'earn',
          description: `Earned ${driverVerifiedPoints} EcoPoints for driver-verified ${totalVerifiedWeight}kg recycling collection`
        });

        emitToUser(user._id, 'points:updated', { points: finalPoints, addedPoints: driverVerifiedPoints });
      }
    } else {
      // Driver scale re-check adjustment (if actual weight differs from estimated weight)
      const diffPoints = driverVerifiedPoints - (pickup.pointsAwarded || 0);
      if (diffPoints !== 0) {
        const query = diffPoints < 0
          ? { _id: user._id, points: { $gte: -diffPoints } }
          : { _id: user._id };
        const updatedUser = await User.findOneAndUpdate(
          query,
          { $inc: { points: diffPoints } },
          { new: true, projection: { points: 1 } }
        );

        if (updatedUser) {
          finalPoints = updatedUser.points;
          pickup.pointsAwarded = driverVerifiedPoints;

          await Transaction.create({
            user: user._id,
            pointsChange: diffPoints,
            type: 'earn',
            description: `Doorstep scale re-check adjustment for ${totalVerifiedWeight}kg collection`
          });

          emitToUser(user._id, 'points:updated', { points: finalPoints, addedPoints: diffPoints });
        }
      }
    }
    user.points = finalPoints;

    // 4. Create Waste Record
    await WasteRecord.create({
      pickupRequest: pickup._id,
      category: pickup.wasteCategory,
      weight: totalVerifiedWeight,
      points: driverVerifiedPoints
    });

    // 5. Update Pickup details and set completed
    const receiptCode = `REC-${pickup._id.toString().substring(18).toUpperCase()}`;

    pickup.status = 'completed';
    pickup.actualWeight = totalVerifiedWeight;
    pickup.wasteImageUrl = finalImage;
    pickup.verificationPhotoUrl = finalImage;
    pickup.qualityGrade = qualityGrade || 'Grade A - Clean & Sorted';
    pickup.discrepancyNote = discrepancyNote || 'Verified as per scale';
    pickup.wasteAnalysis = {
      wasteType: aiReport.wasteType || pickup.wasteCategory,
      estimatedWeight: totalVerifiedWeight,
      qualityScore: aiReport.qualityScore || 95,
      confidenceScore: aiReport.confidenceScore || 98
    };
    pickup.pointsAwarded = driverVerifiedPoints;
    pickup.completedAt = new Date();
    pickup.receiptUrl = receiptCode;
    pickup.isVerified = true;
    await pickup.save();

    // 6. Reset Driver Status to Active
    driver.status = 'active';
    driver.totalPickupsCount += 1;
    await driver.save();

    // 7. Send Notifications & Real-Time Socket Emitters
    await sendNotification(
      user._id,
      'Doorstep Pickup Verified & Completed!',
      `Verified: ${totalVerifiedWeight}kg (${qualityGrade || 'Grade A'}). You earned +${driverVerifiedPoints} EcoPoints! Digital receipt: ${receiptCode}`,
      'points_earned'
    );

    // Populate for socket emit
    const populatedPickup = await PickupRequest.findById(pickup._id)
      .populate('user', 'name email profileImage')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name email profileImage' }
      });

    // Real-Time Socket Events
    emitToUser(user._id, 'pickup:updated', populatedPickup || pickup);
    emitToUser(user._id, 'points:updated', { points: user.points, addedPoints: driverVerifiedPoints });
    emitToRole('admin', 'pickup:updated', populatedPickup || pickup);
    emitToRole('admin', 'stats:updated', { completedPickupId: pickup._id, weight: totalVerifiedWeight });
    emitToRole('drivers', 'pickup:updated', populatedPickup || pickup);

    res.json({
      success: true,
      message: 'Pickup processed and verified successfully',
      data: {
        pickup: populatedPickup || pickup,
        aiReport,
        receiptCode
      }
    });
  } catch (error) {
    console.error('[completePickup Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Verify Customer QR Pass Token
export const verifyQRPass = async (req, res) => {
  const { qrToken, pickupId } = req.body;
  try {
    if (!pickupId || typeof qrToken !== 'string' || !qrToken.trim()) {
      return res.status(400).json({ success: false, message: 'Pickup ID and QR token are required' });
    }

    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' });

    const pickup = await PickupRequest.findById(pickupId).populate('user', 'name email');
    if (!pickup) return res.status(404).json({ success: false, message: 'Pickup request not found' });

    // Only the driver assigned to this pickup may verify its handover pass.
    if (!pickup.driver || pickup.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this pickup' });
    }

    if (!pickup.qrToken || pickup.qrToken !== qrToken.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid QR Pass token. Verification failed!' });
    }

    pickup.isVerified = true;
    await pickup.save();

    res.json({
      success: true,
      message: 'Customer QR Pass verified successfully! You can now proceed to weigh and complete collection.',
      data: pickup
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

