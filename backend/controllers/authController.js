import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Driver from '../models/Driver.js';
import Transaction from '../models/Transaction.js';
import { getJwtSecret } from '../config/jwt.js';

// Generate Token
const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '30d'
  });
};

/**
 * @desc    Register a new user or driver
 * @route   POST /api/auth/signup
 * @access  Public
 */
export const registerUser = async (req, res) => {
  const { name, email, password, role, phone, ward, department, jurisdiction, vehicleNumber, vehicleType, licenseNumber, address } = req.body;

  try {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!cleanEmail || typeof password !== 'string' || password.length < 4) {
      return res.status(400).json({ success: false, message: 'Valid email and password (min 4 characters) are required' });
    }

    // Prevent privilege escalation via public registration (only 'user' or 'driver' allowed)
    const allowedRoles = ['user', 'driver'];
    const safeRole = allowedRoles.includes(role) ? role : 'user';
    
    const userExists = await User.findOne({
      $or: [
        { email: cleanEmail },
        ...(cleanPhone ? [{ phone: cleanPhone }] : [])
      ]
    });

    if (userExists) {
      return res.status(400).json({ success: false, message: 'User with this email or phone already exists' });
    }

    // Prepare default address if provided
    const addresses = address ? [ { ...address, isDefault: true } ] : [];
    const welcomePoints = safeRole === 'driver' ? 0 : 50;

    // Create User with bcrypt-hashed password (never store plaintext accountPassword)
    const user = await User.create({
      name: typeof name === 'string' ? name.trim() : 'EcoReward User',
      email: cleanEmail,
      password,
      accountPassword: '',
      phone: cleanPhone,
      role: safeRole,
      points: welcomePoints,
      ward: ward || 'Ward 12 - Central',
      department: department || (safeRole === 'driver' ? 'Green Waste Logistics' : 'Solid Waste Management'),
      jurisdiction: jurisdiction || 'Coimbatore Municipal Corporation',
      vehicleNumber: vehicleNumber?.trim() || '',
      vehicleType: vehicleType?.trim() || '',
      licenseNumber: licenseNumber?.trim() || '',
      isApproved: true,
      driverStatus: 'active',
      addresses
    });

    if (welcomePoints > 0) {
      await Transaction.create({
        user: user._id,
        pointsChange: welcomePoints,
        type: 'earn',
        description: 'Welcome Bonus for joining EcoReward'
      });
    }

    let driver = null;
    if (role === 'driver') {
      driver = await Driver.create({
        user: user._id,
        name: user.name,
        phone: user.phone,
        licenseNumber: licenseNumber?.trim() || `DL-${vehicleNumber || 'TN38ECO'}`,
        vehicleNumber: vehicleNumber?.trim() || 'TN-38-ECO-9945',
        vehicleType: vehicleType?.trim() || 'E-Rickshaw Tipper (EV)',
        isApproved: true,
        status: 'active',
        currentCoordinates: { lat: 11.0168, lng: 76.9558 }
      });
    }

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        points: user.points,
        addresses: user.addresses,
        ward: user.ward,
        department: user.department,
        jurisdiction: user.jurisdiction,
        vehicleNumber: user.vehicleNumber,
        vehicleType: user.vehicleType,
        licenseNumber: user.licenseNumber,
        driverDetails: driver,
        profileImage: user.profileImage || '',
        token: generateToken(user._id),
        isApproved: true
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Auth user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const loginUser = async (req, res) => {
  const { email, emailOrPhone, password } = req.body;

  try {
    const rawInput = typeof (email || emailOrPhone) === 'string' ? (email || emailOrPhone).trim() : '';
    if (!rawInput || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Email/phone and password are required' });
    }

    const cleanInput = rawInput.toLowerCase();
    const cleanPhone = rawInput.replace(/\D/g, '');

    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        ...(cleanPhone.length >= 10 ? [{ phone: cleanPhone }] : [{ phone: cleanInput }])
      ]
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email/phone or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email/phone or password' });
    }

    let isApproved = true;
    let driverDetails = null;

    // Record login metadata without saving plaintext passwords
    user.lastLogin = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    if (cleanPhone.length >= 10 && !user.phone) {
      user.phone = cleanPhone;
    }
    await user.save();

    // If driver, check and attach approval and driver details
    if (user.role === 'driver') {
      let driver = await Driver.findOne({ user: user._id });
      if (!driver) {
        driver = await Driver.create({
          user: user._id,
          name: user.name,
          phone: user.phone,
          vehicleNumber: user.vehicleNumber || 'TN-38-ECO-9945',
          vehicleType: user.vehicleType || 'E-Rickshaw Tipper (EV)',
          licenseNumber: user.licenseNumber || 'TN38-2024-009945',
          isApproved: true,
          status: 'active'
        });
      }
      isApproved = driver.isApproved;
      driverDetails = driver;
    }

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        points: user.points,
        addresses: user.addresses,
        ward: user.ward,
        department: user.department,
        jurisdiction: user.jurisdiction,
        vehicleNumber: user.vehicleNumber,
        vehicleType: user.vehicleType,
        licenseNumber: user.licenseNumber,
        driverDetails,
        profileImage: user.profileImage || '',
        lastLogin: user.lastLogin,
        loginCount: user.loginCount,
        createdAt: user.createdAt,
        token: generateToken(user._id),
        isApproved
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Forgot Password Request
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const resetToken = jwt.sign({ id: user._id }, getJwtSecret(), {
      expiresIn: '10m'
    });

    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

    res.json({
      success: true,
      message: 'If an account matches that email, password reset instructions have been processed.',
      ...(isProd ? {} : { resetToken })
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Reset Password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req, res) => {
  const { resetToken, newPassword } = req.body;
  try {
    if (!resetToken || !newPassword) {
      return res.status(400).json({ success: false, message: 'Reset token and new password are required' });
    }

    const decoded = jwt.verify(resetToken, getJwtSecret());
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Set new password
    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password reset successful' });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  }
};

/**
 * @desc    Get Current User profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -accountPassword');
    if (user) {
      let isApproved = true;
      let driverDetails = null;

      if (user.role === 'driver') {
        const driver = await Driver.findOne({ user: user._id });
        if (driver) {
          isApproved = driver.isApproved;
          driverDetails = driver;
        }
      }

      res.json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone || '',
          role: user.role,
          points: user.points,
          addresses: user.addresses,
          ward: user.ward,
          department: user.department,
          jurisdiction: user.jurisdiction,
          vehicleNumber: user.vehicleNumber || driverDetails?.vehicleNumber || '',
          vehicleType: user.vehicleType || driverDetails?.vehicleType || '',
          licenseNumber: user.licenseNumber || driverDetails?.licenseNumber || '',
          profileImage: user.profileImage,
          isApproved,
          driverDetails
        }
      });
    } else {
      res.status(404).json({ success: false, message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update Current User profile (all roles)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
    user.profileImage = req.body.profileImage || user.profileImage;
    if (req.body.ward) user.ward = req.body.ward;
    if (req.body.department) user.department = req.body.department;
    if (req.body.jurisdiction) user.jurisdiction = req.body.jurisdiction;
    if (req.body.vehicleNumber) user.vehicleNumber = req.body.vehicleNumber;
    if (req.body.vehicleType) user.vehicleType = req.body.vehicleType;
    if (req.body.licenseNumber) user.licenseNumber = req.body.licenseNumber;

    if (req.body.password) {
      user.password = req.body.password;
      user.accountPassword = '';
    }

    const updatedUser = await user.save();

    let isApproved = true;
    let driverDetails = null;

    if (updatedUser.role === 'driver') {
      let driver = await Driver.findOne({ user: updatedUser._id });
      if (!driver) {
        driver = await Driver.create({
          user: updatedUser._id,
          name: updatedUser.name,
          phone: updatedUser.phone,
          vehicleNumber: updatedUser.vehicleNumber || 'TN-38-ECO-9945',
          vehicleType: updatedUser.vehicleType || 'E-Rickshaw Tipper (EV)',
          licenseNumber: updatedUser.licenseNumber || 'TN38-2024-009945',
          isApproved: true,
          status: 'active'
        });
      } else {
        if (req.body.vehicleNumber) driver.vehicleNumber = req.body.vehicleNumber;
        if (req.body.vehicleType) driver.vehicleType = req.body.vehicleType;
        if (req.body.licenseNumber) driver.licenseNumber = req.body.licenseNumber;
        driver.name = updatedUser.name;
        driver.phone = updatedUser.phone;
        await driver.save();
      }
      isApproved = driver.isApproved;
      driverDetails = driver;
    }

    res.json({
      success: true,
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        points: updatedUser.points,
        addresses: updatedUser.addresses,
        ward: updatedUser.ward,
        department: updatedUser.department,
        jurisdiction: updatedUser.jurisdiction,
        vehicleNumber: updatedUser.vehicleNumber || driverDetails?.vehicleNumber || '',
        vehicleType: updatedUser.vehicleType || driverDetails?.vehicleType || '',
        licenseNumber: updatedUser.licenseNumber || driverDetails?.licenseNumber || '',
        profileImage: updatedUser.profileImage,
        isApproved,
        driverDetails
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Upload profile picture (avatar file)
 * @route   POST /api/auth/upload-avatar
 * @access  Private
 */
export const uploadAvatarImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded' });
    }

    const imageUrl = `/uploads/profiles/${req.file.filename}`;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.profileImage = imageUrl;
    await user.save();

    res.json({
      success: true,
      message: 'Profile picture uploaded and saved successfully',
      imageUrl,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        points: user.points,
        addresses: user.addresses,
        profileImage: user.profileImage
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get Public Leaderboard for Landing Page
 * @route   GET /api/auth/leaderboard
 * @access  Public
 */
export const getPublicLeaderboard = async (req, res) => {
  try {
    const topUsers = await User.find({})
      .select('name points profileImage role')
      .sort({ points: -1 })
      .limit(10)
      .lean();

    const formatted = topUsers.map((u, index) => {
      const pts = u.points || 0;
      let badge = '🎖️ Rising Star';
      let tier = 'Green Warrior';

      if (index === 0) { tier = 'Recycling Champion'; badge = '🏆 Gold Recycler'; }
      else if (index === 1) { tier = 'Eco Hero'; badge = '🥇 Silver Recycler'; }
      else if (index === 2) { tier = 'Planet Saver'; badge = '🥈 Bronze Recycler'; }
      else if (pts > 300) { tier = 'Green Warrior'; badge = '🌿 Eco Leader'; }
      else { tier = 'Eco Scout'; badge = '🌱 Green Scout'; }

      return {
        _id: u._id,
        rank: index + 1,
        name: u.name,
        avatar: u.profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=10b981&color=fff`,
        points: pts,
        recycledKg: parseFloat((pts * 0.15).toFixed(1)),
        badge,
        tier
      };
    });

    res.json({ success: true, data: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



