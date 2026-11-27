import './config/env.js';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB, { getDBStatus } from './config/db.js';
import { initSocket } from './config/socket.js';
import { compressionMiddleware } from './middleware/compression.js';
import { sanitizeNoSQL, authLimiter } from './middleware/security.js';

// Route Imports
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import advancedRoutes from './routes/advancedRoutes.js';
import municipalityRoutes from './routes/municipalityRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { startMorningWasteScheduler } from './services/morningScheduler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Warm up DB connection in background without crashing unhandled
connectDB().catch((err) => {
  console.warn('Initial DB connection warning:', err.message);
});

const app = express();
const server = http.createServer(app);

// HTTP Keep-Alive & Sockets Configuration for high concurrent throughput
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

// Initialize Socket.IO Server
initSocket(server);

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: '*', // Set specific domain in production
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Performance Middleware: HTTP Compression (Gzip / Deflate for fast JSON payloads)
app.use(compressionMiddleware({ threshold: 1024, level: 6 }));

// Serve uploads folder for user DP / profile images with client-side caching
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '7d',
  etag: true
}));

// Body parser with 50mb limit for profile image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Strip MongoDB operator keys ($..., .) from request body, query, params
app.use(sanitizeNoSQL);

// Rate Limiting (Prevent abuse)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per window
  message: { success: false, message: 'Too many requests from this IP, please try again later.' }
});
app.use('/api/', limiter);

// Ensure MongoDB connection before servicing /api routes
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
  } catch (err) {
    console.warn('DB connect on request warning:', err.message);
  }
  next();
});

// Database Healthcheck Endpoint (verifies live MongoDB connection to ecoreward)
app.get(['/api/health', '/api'], async (req, res) => {
  try {
    await connectDB();
    const db = getDBStatus();
    return res.status(db.connected ? 200 : 503).json({
      success: db.connected,
      message: db.connected ? 'EcoReward API & MongoDB connected' : 'Database not connected',
      database: db.dbName,
      dbStatus: db,
      timestamp: new Date()
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      message: 'Database connection failed',
      error: err.message,
      dbStatus: getDBStatus(),
      timestamp: new Date()
    });
  }
});

// Ensure DB connection is ready before handling API requests (important for serverless cold starts)
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please check MONGODB_URI configuration.',
      error: err.message
    });
  }
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/advanced', advancedRoutes);
app.use('/api/municipality', municipalityRoutes);
app.use('/api/notifications', notificationRoutes);

// Root Healthcheck
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'EcoReward AI Waste Management System API is running...',
    version: '1.0.0',
    timestamp: new Date()
  });
});

// Custom 404 Route
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found - ${req.originalUrl}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Global Error Handler]', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`🚀 Server & WebSockets running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    // Start automated 6:00 AM IST daily morning waste alert scheduler
    startMorningWasteScheduler();
  });
}

export default app;

