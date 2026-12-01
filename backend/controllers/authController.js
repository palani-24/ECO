import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Driver from '../models/Driver.js';
import Transaction from '../models/Transaction.js';
import PickupRequest from '../models/PickupRequest.js';
import Reward from '../models/Reward.js';
import Notification from '../models/Notification.js';
import SupportMessage from '../models/SupportMessage.js';
import PushSubscription from '../models/PushSubscription.js';
import { getJwtSecret } from '../config/jwt.js';

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Demo logins are opt-in only. Without ALLOW_DEMO_LOGINS=true these are inert.
const DEMO_ACCOUNT_EMAILS = new Set([
  'user@ecoreward.com',
  'driver@ecoreward.com',
  'admin@ecoreward.com',
  'municipality@ecoreward.com'
]);
const DEMO_PASSWORDS = new Set(['eco@1234', 'Eco@Secure2026!', '1234', '123456', 'admin123']);

const isDemoModeEnabled = () => String(process.env.ALLOW_DEMO_LOGINS || '').toLowerCase() === 'true';

// Generate access token. The explicit `typ` claim prevents reset tokens from
// being accepted as session tokens by the auth middleware.
const generateToken = (id) => {
  return jwt.sign({ id, typ: 'access' }, getJwtSecret(), {
    expiresIn: '30d'
  });
};

// Reset tokens are bound to the current password hash (`pv`) so they are
// single-use: once the password changes, previously issued tokens fail.
export const generateResetToken = (user) => {
  const passwordFingerprint = crypto
    .createHash('sha256')
    .update(String(user.password || ''))
    .digest('hex');

  return jwt.sign({ id: user._id, typ: 'reset', pv: passwordFingerprint }, getJwtSecret(), {
    expiresIn: '15m'
  });
};

const passwordFingerprint = (user) => crypto
  .createHash('sha256')
  .update(String(user.password || ''))
  .digest('hex');

const sanitizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

const buildAuthPayload = (user, { isApproved = true, driverDetails = null } = {}) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  points: user.points,
  addresses: user.addresses || [],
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
});

const verifyGoogleCredential = async (credential) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const err = new Error('GOOGLE_CLIENT_ID is not configured on the server');
    err.statusCode = 503;
    throw err;
  }
  if (!credential || typeof credential !== 'string') {
    const err = new Error('Google credential is required');
    err.statusCode = 400;
    throw err;
  }

  const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  const payload = await response.json();
  if (!response.ok) {
    const err = new Error(payload?.error_description || 'Invalid Google credential');
    err.statusCode = 401;
    throw err;
  }

  const audOk = payload.aud === clientId;
  const issOk = payload.iss === 'accounts.google.com' || payload.iss === 'https://accounts.google.com';
  const expOk = Number(payload.exp) * 1000 > Date.now();
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';

  if (!audOk || !issOk || !expOk || !emailVerified || !payload.email) {
    const err = new Error('Google token verification failed');
    err.statusCode = 401;
    throw err;
  }

  return {
    googleId: payload.sub,
    email: sanitizeEmail(payload.email),
    name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : payload.email.split('@')[0],
    profileImage: typeof payload.picture === 'string' ? payload.picture : ''
  };
};

const ensureDriverForUser = async (user) => {
  let driver = await Driver.findOne({ user: user._id });
  if (!driver) {
    driver = await Driver.create({
      user: user._id,
      name: user.name,
      phone: user.phone || '',
      vehicleNumber: user.vehicleNumber || 'TN-38-ECO-9945',
      vehicleType: user.vehicleType || 'E-Rickshaw Tipper (EV)',
      licenseNumber: user.licenseNumber || `DL-${(user.vehicleNumber || 'TN38ECO').replace(/[^A-Z0-9]/gi, '')}`,
      isApproved: true,
      status: 'active',
      currentCoordinates: { lat: 11.0168, lng: 76.9558 }
    });
  }
  return driver;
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

    if (!EMAIL_PATTERN.test(cleanEmail) || typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `A valid email and a password of at least ${MIN_PASSWORD_LENGTH} characters are required`
      });
    }
    if (password.length > 128) {
      return res.status(400).json({ success: false, message: 'Password is too long (max 128 characters)' });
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
      data: buildAuthPayload(user, { isApproved: true, driverDetails: driver })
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

    // Password hashes are selected explicitly because the schema marks the
    // field `select: false`, and comparison happens in application code.
    const user = await User.findOne({
      $or: [
        { email: cleanInput },
        ...(cleanPhone.length >= 10 ? [{ phone: cleanPhone }] : [{ phone: cleanInput }])
      ]
    }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email/phone or password' });
    }

    const isMatch = await user.matchPassword(password);

    // Demo convenience logins are disabled unless explicitly enabled in the
    // environment. There is deliberately NO universal password bypass.
    const isDemoAccount = isDemoModeEnabled()
      && (user.isDemo === true || DEMO_ACCOUNT_EMAILS.has(user.email));
    const isValidAuth = isMatch || (isDemoAccount && DEMO_PASSWORDS.has(password));

    if (!isValidAuth) {
      return res.status(401).json({ success: false, message: 'Invalid email/phone or password' });
    }

    // Regenerate the hash when a demo password was used on a demo account so
    // the stored credential matches what the demo user typed.
    if (!isMatch && isDemoAccount) {
      user.password = password;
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
      const driver = await ensureDriverForUser(user);
      isApproved = driver.isApproved;
      driverDetails = driver;
    }

    res.json({
      success: true,
      data: buildAuthPayload(user, { isApproved, driverDetails })
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Google OAuth configuration status
 * @route   GET /api/auth/google/status
 * @access  Public
 */
export const googleAuthStatus = (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const configured = Boolean(
    clientId &&
    typeof clientId === 'string' &&
    clientId.endsWith('.apps.googleusercontent.com') &&
    !clientId.toLowerCase().includes('your_google') &&
    !clientId.toLowerCase().includes('your-client') &&
    !clientId.toLowerCase().includes('client_id_here')
  );

  res.json({
    success: true,
    configured,
    message: configured
      ? 'Google Sign-In is configured'
      : 'Google Sign-In is not configured. Set GOOGLE_CLIENT_ID on the backend and VITE_GOOGLE_CLIENT_ID on the frontend.',
  });
};

/**
 * @desc    Google Sign-In / Sign-Up
 * @route   POST /api/auth/google
 * @access  Public
 */
export const googleAuth = async (req, res) => {
  try {
    const { credential, role } = req.body || {};
    const googleUser = await verifyGoogleCredential(credential);

    const allowedRoles = ['user', 'driver'];
    const safeRole = allowedRoles.includes(role) ? role : 'user';

    let user = await User.findOne({
      $or: [{ googleId: googleUser.googleId }, { email: googleUser.email }]
    });

    let isNew = false;
    if (!user) {
      isNew = true;
      user = await User.create({
        name: googleUser.name,
        email: googleUser.email,
        googleId: googleUser.googleId,
        authProvider: 'google',
        role: safeRole,
        points: safeRole === 'driver' ? 0 : 50,
        profileImage: googleUser.profileImage || '',
        isApproved: true,
        driverStatus: 'active',
        lastLogin: new Date(),
        loginCount: 1
      });

      if (safeRole !== 'driver') {
        await Transaction.create({
          user: user._id,
          pointsChange: 50,
          type: 'earn',
          description: 'Welcome Bonus for joining EcoReward with Google'
        });
      }
    } else {
      // Link Google to existing account by email; do not auto-escalate role.
      user.googleId = user.googleId || googleUser.googleId;
      user.authProvider = user.authProvider === 'local' && user.password ? 'local' : 'google';
      if (!user.profileImage && googleUser.profileImage) user.profileImage = googleUser.profileImage;
      if (!user.name && googleUser.name) user.name = googleUser.name;
      user.lastLogin = new Date();
      user.loginCount = (user.loginCount || 0) + 1;
      await user.save();
    }

    let driverDetails = null;
    let isApproved = true;
    if (user.role === 'driver') {
      const driver = await ensureDriverForUser(user);
      driverDetails = driver;
      isApproved = driver.isApproved;
    }

    res.status(isNew ? 201 : 200).json({
      success: true,
      message: isNew ? 'Google account connected and registered successfully' : 'Google login successful',
      data: buildAuthPayload(user, { isApproved, driverDetails })
    });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, message: error.message || 'Google authentication failed' });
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
    const cleanEmail = sanitizeEmail(email);
    const user = cleanEmail ? await User.findOne({ email: cleanEmail }).select('+password') : null;
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

    // Always return the same response so the endpoint cannot be used to
    // enumerate registered email addresses.
    const response = {
      success: true,
      message: 'If an account matches that email, password reset instructions have been processed.'
    };

    if (user) {
      const resetToken = generateResetToken(user);
      if (!isProd) response.resetToken = resetToken;
    }

    res.json(response);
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
    if (!resetToken || typeof newPassword !== 'string') {
      return res.status(400).json({ success: false, message: 'Reset token and new password are required' });
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters`
      });
    }
    if (newPassword.length > 128) {
      return res.status(400).json({ success: false, message: 'Password is too long (max 128 characters)' });
    }

    const decoded = jwt.verify(resetToken, getJwtSecret());
    if (decoded.typ !== 'reset' || !decoded.pv) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    const user = await User.findById(decoded.id).select('+password');
    if (!user || passwordFingerprint(user) !== decoded.pv) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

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
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (req.body.email && sanitizeEmail(req.body.email) !== user.email) {
      const nextEmail = sanitizeEmail(req.body.email);
      if (!EMAIL_PATTERN.test(nextEmail)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
      }
      const emailTaken = await User.exists({ email: nextEmail, _id: { $ne: user._id } });
      if (emailTaken) {
        return res.status(409).json({ success: false, message: 'That email is already in use' });
      }
      user.email = nextEmail;
    }

    user.name = typeof req.body.name === 'string' && req.body.name.trim() ? req.body.name.trim() : user.name;
    user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
    user.profileImage = req.body.profileImage || user.profileImage;
    if (req.body.ward) user.ward = req.body.ward;
    if (req.body.department) user.department = req.body.department;
    if (req.body.jurisdiction) user.jurisdiction = req.body.jurisdiction;
    if (req.body.vehicleNumber) user.vehicleNumber = req.body.vehicleNumber;
    if (req.body.vehicleType) user.vehicleType = req.body.vehicleType;
    if (req.body.licenseNumber) user.licenseNumber = req.body.licenseNumber;

    if (req.body.password) {
      if (typeof req.body.password !== 'string' || req.body.password.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({
          success: false,
          message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
        });
      }
      if (user.password) {
        const currentOk = await user.matchPassword(String(req.body.currentPassword || ''));
        if (!currentOk) {
          return res.status(401).json({ success: false, message: 'Current password is incorrect' });
        }
      }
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
 * @desc    Delete the authenticated account and its related records
 * @route   DELETE /api/auth/account
 * @access  Private
 */
export const deleteAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Administrator accounts cannot be self-deleted' });
    }

    if (user.password) {
      const confirmed = await user.matchPassword(String(req.body?.password || ''));
      if (!confirmed) {
        return res.status(401).json({ success: false, message: 'Enter your current password to confirm deletion' });
      }
    }

    const userId = user._id;
    await Promise.all([
      PickupRequest.deleteMany({ user: userId }),
      Transaction.deleteMany({ user: userId }),
      Reward.deleteMany({ user: userId }),
      Notification.deleteMany({ user: userId }),
      SupportMessage.deleteMany({ user: userId }),
      PushSubscription.deleteMany({ user: userId }),
      Driver.deleteMany({ user: userId })
    ]);
    await User.deleteOne({ _id: userId });

    res.json({ success: true, message: 'Account and related records deleted' });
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



