import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/jwt.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.split(' ')[1];
  }
  return null;
};

const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, getJwtSecret());
  // Only session tokens may authenticate requests. Password-reset tokens
  // carry a different `typ` claim and are rejected here.
  if (decoded.typ && decoded.typ !== 'access') {
    const err = new Error('Invalid token type');
    err.statusCode = 401;
    throw err;
  }
  return decoded;
};

export const protect = async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = await User.findById(decoded.id).select('-password -accountPassword');
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
    }
    return next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
  }
};

/**
 * Populates `req.user` when a valid session token is present but never rejects
 * the request. Useful for endpoints that are public yet benefit from identity
 * (for example push subscriptions that can be linked to a signed-in citizen).
 */
export const optionalAuth = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    req.user = await User.findById(decoded.id).select('-password -accountPassword');
  } catch {
    req.user = null;
  }
  return next();
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user?.role || 'none'}' is not authorized to access this route`
      });
    }
    next();
  };
};
