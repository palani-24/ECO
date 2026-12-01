import WasteRecord from '../models/WasteRecord.js';
import PickupRequest from '../models/PickupRequest.js';
import User from '../models/User.js';
import Driver from '../models/Driver.js';
import IllegalDumpReport from '../models/IllegalDumpReport.js';
import Transaction from '../models/Transaction.js';
import { emitToRole, emitToUser } from '../config/socket.js';

// Emission factors per kg of waste recycled (based on EPA / IPCC WARM models)
const ESG_FACTORS = {
  Plastic: { co2PerKg: 1.65, kwhPerKg: 5.8, waterSavedLiters: 24, treesPerTon: 18 },
  Paper: { co2PerKg: 1.22, kwhPerKg: 4.1, waterSavedLiters: 28, treesPerTon: 17 },
  Metal: { co2PerKg: 4.20, kwhPerKg: 14.0, waterSavedLiters: 40, treesPerTon: 25 },
  'E-Waste': { co2PerKg: 3.10, kwhPerKg: 9.5, waterSavedLiters: 35, treesPerTon: 22 },
  Glass: { co2PerKg: 0.35, kwhPerKg: 1.2, waterSavedLiters: 5, treesPerTon: 3 },
  Organic: { co2PerKg: 0.60, kwhPerKg: 0.8, waterSavedLiters: 12, treesPerTon: 6 }
};

/**
 * @desc    Get comprehensive Municipality Dashboard Analytics
 * @route   GET /api/municipality/stats
 * @access  Private (Municipality & Admin)
 */
export const getMunicipalityStats = async (req, res) => {
  try {
    // 1. Fetch total waste records and dashboard counts concurrently
    const [
      wasteRecords,
      totalPickups,
      completedPickups,
      pendingPickups,
      totalCitizens,
      activeDrivers,
      openGrievances,
      resolvedGrievances
    ] = await Promise.all([
      WasteRecord.find().select('category weight points').lean(),
      PickupRequest.countDocuments(),
      PickupRequest.countDocuments({ status: 'completed' }),
      PickupRequest.countDocuments({ status: { $in: ['pending', 'assigned', 'accepted'] } }),
      User.countDocuments({ role: 'user' }),
      Driver.countDocuments({ status: 'active' }),
      IllegalDumpReport.countDocuments({ status: { $in: ['reported', 'assigned', 'in_progress'] } }),
      IllegalDumpReport.countDocuments({ status: 'cleaned' })
    ]);

    // Aggregate category-wise weights
    const categoryTotals = {
      Plastic: 0,
      Paper: 0,
      Metal: 0,
      'E-Waste': 0,
      Glass: 0,
      Organic: 0
    };

    let totalWeightKg = 0;
    let totalPointsDistributed = 0;

    wasteRecords.forEach((record) => {
      const cat = record.category || 'Plastic';
      const weight = Number(record.weight) || 0;
      if (categoryTotals[cat] !== undefined) {
        categoryTotals[cat] += weight;
      } else {
        categoryTotals[cat] = (categoryTotals[cat] || 0) + weight;
      }
      totalWeightKg += weight;
      totalPointsDistributed += (record.points || 0);
    });

    // Empty databases now report zero; sample baselines are never presented as
    // live municipal performance.

    // Calculate Real-Time ESG / Environmental Footprint
    let totalCO2SavedKg = 0;
    let totalEnergySavedKwh = 0;
    let totalWaterSavedLiters = 0;

    Object.keys(categoryTotals).forEach((cat) => {
      const w = categoryTotals[cat] || 0;
      const factor = ESG_FACTORS[cat] || ESG_FACTORS.Plastic;
      totalCO2SavedKg += w * factor.co2PerKg;
      totalEnergySavedKwh += w * factor.kwhPerKg;
      totalWaterSavedLiters += w * factor.waterSavedLiters;
    });

    const treesSavedEquivalent = Math.round((totalCO2SavedKg / 21.77) * 10) / 10; // ~21.77 kg CO2 absorbed per mature tree per year
    const landfillDivertedM3 = Math.round((totalWeightKg * 0.0024) * 100) / 100;

    // Ward-wise performance derived from recorded pickup locations. Pickup
    // addresses store `city`; when no records exist this array stays empty.
    const wardRows = await PickupRequest.aggregate([
      {
        $group: {
          _id: '$pickupAddress.city',
          totalWasteKg: { $sum: { $ifNull: ['$actualWeight', '$estimatedWeight'] } },
          pickups: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }
      },
      { $sort: { totalWasteKg: -1 } }
    ]);

    const wardStats = wardRows
      .filter((row) => Boolean(row._id))
      .map((row, idx) => {
        const efficiency = row.pickups > 0 ? Math.round((row.completed / row.pickups) * 100) : 0;
        return {
          ward: row._id,
          wardNumber: idx + 1,
          totalWeightKg: Math.round((row.totalWasteKg || 0) * 10) / 10,
          activePickups: row.pickups - row.completed,
          cleanlinessScore: efficiency,
          divertedPct: efficiency,
          status: efficiency >= 85 ? 'Excellent' : efficiency >= 60 ? 'Good' : 'Needs Attention'
        };
      });

    res.json({
      success: true,
      data: {
        summary: {
          totalWeightKg: Math.round(totalWeightKg * 10) / 10,
          totalTons: Math.round((totalWeightKg / 1000) * 100) / 100,
          totalPickups,
          completedPickups,
          pendingPickups,
          pickupEfficiencyPct: totalPickups ? Math.round((completedPickups / totalPickups) * 100) : 0,
          totalCitizens,
          activeDrivers,
          openGrievances,
          resolvedGrievances,
          totalPointsDistributed
        },
        dataSource: 'live',
        esgImpact: {
          co2SavedKg: Math.round(totalCO2SavedKg * 10) / 10,
          co2SavedTons: Math.round((totalCO2SavedKg / 1000) * 100) / 100,
          treesSavedEquivalent,
          energySavedKwh: Math.round(totalEnergySavedKwh),
          waterSavedLiters: Math.round(totalWaterSavedLiters),
          landfillDivertedM3
        },
        categoryBreakdown: categoryTotals,
        wardStats
      }
    });
  } catch (error) {
    console.error('[getMunicipalityStats Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get GIS Heatmap Coordinates for waste volume and dump spots
 * @route   GET /api/municipality/heatmap-data
 * @access  Private (Municipality & Admin)
 */
export const getHeatmapData = async (req, res) => {
  try {
    const [pickups, dumpReports] = await Promise.all([
      PickupRequest.find({ status: { $in: ['completed', 'accepted', 'assigned'] } })
        .select('wasteCategory estimatedWeight actualWeight pickupAddress createdAt status')
        .lean(),
      IllegalDumpReport.find()
        .select('wasteType estimatedSeverity location status createdAt photoUrl')
        .lean()
    ]);

    // Base coordinates around Coimbatore Central (11.0168° N, 76.9558° E)
    const baseLat = 11.0168;
    const baseLng = 76.9558;

    const heatPoints = [];

    // Map existing pickups
    pickups.forEach((p, i) => {
      const weight = p.actualWeight || p.estimatedWeight || 5;
      const angle = (i * 47) % 360;
      const radius = 0.015 + ((i % 10) * 0.004);
      const lat = baseLat + Math.cos(angle) * radius;
      const lng = baseLng + Math.sin(angle) * radius;

      heatPoints.push({
        id: p._id,
        type: 'pickup',
        category: p.wasteCategory,
        weightKg: weight,
        intensity: Math.min(1.0, weight / 20),
        lat,
        lng,
        address: `${p.pickupAddress?.street || 'Street not recorded'}, ${p.pickupAddress?.city || 'City not recorded'}`,
        status: p.status,
        isEstimatedLocation: true
      });
    });

    // Map illegal dumps
    dumpReports.forEach((d) => {
      heatPoints.push({
        id: d._id,
        type: 'illegal_dump',
        category: d.wasteType,
        severity: d.estimatedSeverity,
        intensity: d.estimatedSeverity === 'Critical Hazard' ? 1.0 : d.estimatedSeverity === 'High' ? 0.8 : 0.5,
        lat: d.location?.lat ?? baseLat,
        lng: d.location?.lng ?? baseLng,
        address: d.location?.address || 'Location not recorded',
        status: d.status,
        photoUrl: d.photoUrl,
        isEstimatedLocation: !d.location?.lat || !d.location?.lng
      });
    });

    res.json({
      success: true,
      center: { lat: baseLat, lng: baseLng },
      count: heatPoints.length,
      notice: heatPoints.length === 0
        ? 'No waste reports are available yet. Collection points will appear here as pickups are recorded.'
        : 'Pickup markers use approximate area coordinates; only illegal-dump reports carry exact GPS positions.',
      data: heatPoints
    });
  } catch (error) {
    console.error('[getHeatmapData Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get citizen illegal dumping grievance reports
 * @route   GET /api/municipality/dump-reports
 * @access  Private
 */
export const getIllegalDumpReports = async (req, res) => {
  try {
    const { status, ward } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (ward && ward !== 'all') filter['location.ward'] = new RegExp(ward, 'i');

    const reports = await IllegalDumpReport.find(filter)
      .populate('reporter', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Citizen reports illegal waste dumping
 * @route   POST /api/municipality/report-dump
 * @access  Private (User)
 */
export const createIllegalDumpReport = async (req, res) => {
  try {
    const { photoUrl, address, ward, lat, lng, wasteType, estimatedSeverity, description } = req.body;

    if (!photoUrl || !address) {
      return res.status(400).json({ success: false, message: 'Photo and location address are required' });
    }

    const report = await IllegalDumpReport.create({
      reporter: req.user._id,
      photoUrl,
      location: {
        address,
        ward: ward || 'Ward 12 - Central',
        lat: Number(lat) || 11.0168,
        lng: Number(lng) || 76.9558
      },
      wasteType: wasteType || 'Mixed Garbage',
      estimatedSeverity: estimatedSeverity || 'Medium',
      description: description || '',
      status: 'reported'
    });

    const populatedReport = await IllegalDumpReport.findById(report._id).populate('reporter', 'name email phone');

    // Notify Municipality Officers via Socket
    emitToRole('municipality', 'dump_report:new', populatedReport);
    emitToRole('admin', 'dump_report:new', populatedReport);

    res.status(201).json({
      success: true,
      message: 'Grievance reported successfully. Municipality sanitation team notified.',
      data: populatedReport
    });
  } catch (error) {
    console.error('[createIllegalDumpReport Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Municipality updates status of illegal dump grievance (Assign / Clean / Reward)
 * @route   PATCH /api/municipality/dump-reports/:id
 * @access  Private (Municipality & Admin)
 */
export const updateDumpReportStatus = async (req, res) => {
  try {
    const { status, assignedTeam, assignedVehicle, cleanedPhotoUrl, resolutionNotes } = req.body;
    const report = await IllegalDumpReport.findById(req.params.id).populate('reporter');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Dump report not found' });
    }

    if (status) report.status = status;
    if (assignedTeam) report.assignedTeam = assignedTeam;
    if (assignedVehicle) report.assignedVehicle = assignedVehicle;
    if (cleanedPhotoUrl) report.cleanedPhotoUrl = cleanedPhotoUrl;
    if (resolutionNotes) report.resolutionNotes = resolutionNotes;

    // If resolved and cleaned, credit reward points to citizen
    if (status === 'cleaned') {
      report.resolvedAt = new Date();
      if (!report.rewardCredited && report.reporter) {
        const citizen = await User.findById(report.reporter._id);
        if (citizen) {
          const rewardPts = report.rewardPoints || 50;
          citizen.points += rewardPts;
          await citizen.save();

          await Transaction.create({
            user: citizen._id,
            pointsChange: rewardPts,
            type: 'earn',
            description: `Citizen Vigilance Reward: Resolved garbage report in ${report.location.ward}`
          });

          report.rewardCredited = true;
          emitToUser(citizen._id, 'points:updated', { points: citizen.points, addedPoints: rewardPts });
        }
      }
    }

    await report.save();

    const updated = await IllegalDumpReport.findById(report._id).populate('reporter', 'name email phone');
    emitToRole('municipality', 'dump_report:updated', updated);
    if (report.reporter) {
      emitToUser(report.reporter._id || report.reporter, 'dump_report:status_change', updated);
    }

    res.json({
      success: true,
      message: `Report updated to status: ${status}`,
      data: updated
    });
  } catch (error) {
    console.error('[updateDumpReportStatus Error]:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get Circular Economy & Recycling Traceability Journey
 * @route   GET /api/municipality/traceability
 * @access  Public / Authenticated
 */
export const getRecyclingTraceability = async (req, res) => {
  try {
    // Build traceability from completed pickups only. Downstream processing
    // stages remain pending because no recycler/MRF intake records exist yet.
    const pickups = await PickupRequest.find({ status: 'completed' })
      .select('wasteCategory actualWeight estimatedWeight completedAt createdAt pickupAddress')
      .lean();

    const grouped = new Map();
    for (const pickup of pickups) {
      const category = pickup.wasteCategory || 'Mixed';
      const weight = Number(pickup.actualWeight ?? pickup.estimatedWeight) || 0;
      const date = pickup.completedAt || pickup.createdAt || new Date();
      const entry = grouped.get(category) || {
        weight: 0,
        count: 0,
        lastDate: date,
        wards: new Set()
      };
      entry.weight += weight;
      entry.count += 1;
      if (date > entry.lastDate) entry.lastDate = date;
      if (pickup.pickupAddress?.city) entry.wards.add(pickup.pickupAddress.city);
      grouped.set(category, entry);
    }

    const monthKey = new Date().toISOString().slice(0, 7);
    const batches = Array.from(grouped.entries()).map(([category, entry]) => {
      const collectedKg = Math.round(entry.weight * 100) / 100;
      const dateLabel = entry.lastDate instanceof Date
        ? entry.lastDate.toISOString().slice(0, 10)
        : String(entry.lastDate).slice(0, 10);

      return {
        batchId: `BATCH-${category.replace(/[^a-z0-9]/gi, '-').toUpperCase()}-${monthKey}`,
        category,
        collectedTons: Math.round((collectedKg / 1000) * 100) / 100,
        sourceWards: Array.from(entry.wards),
        stages: [
          {
            stage: 'Doorstep Collection',
            location: `${entry.count} verified household pickup${entry.count === 1 ? '' : 's'}`,
            date: dateLabel,
            status: 'completed',
            badge: `${collectedKg} kg recorded`
          },
          {
            stage: 'Material Recovery Facility (MRF)',
            location: 'Awaiting recycler intake record',
            date: 'Pending',
            status: 'pending',
            badge: 'Not yet traced'
          },
          {
            stage: 'Reprocessing & Manufacturing',
            location: 'Awaiting processor batch record',
            date: 'Pending',
            status: 'pending',
            badge: 'Not yet traced'
          },
          {
            stage: 'Upcycled Product in EcoStore',
            location: 'Awaiting product listing link',
            date: 'Pending',
            status: 'pending',
            badge: 'Not yet traced'
          }
        ],
        carbonOffsetKg: Math.round(collectedKg * 1.8),
        energySavedKwh: Math.round(collectedKg * 5.8),
        upcycledProductsCount: 0,
        notice: 'Only collection is currently traceable. Processing stages appear as pending until recycler records are linked.'
      };
    });

    res.json({
      success: true,
      notice: batches.length === 0
        ? 'No completed pickups are available to trace yet.'
        : 'Downstream processing stages are shown as pending until verified partner records are connected.',
      data: batches
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
