import mongoose from 'mongoose';

// Cache connection across serverless invocations / hot reloads
const cached = globalThis.__ecoMongooseCache || (globalThis.__ecoMongooseCache = {
  conn: null,
  promise: null
});

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

export const getDBStatus = () => {
  const state = mongoose.connection.readyState;
  return {
    connected: state === 1,
    readyState: state,
    status: READY_STATES[state] || 'unknown',
    dbName: mongoose.connection.name || 'ecoreward',
    host: mongoose.connection.host || null
  };
};

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const connUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecoreward';
  const isServerless = Boolean(process.env.VERCEL);

  if (!cached.promise) {
    cached.promise = mongoose.connect(connUri, {
      maxPoolSize: isServerless ? 10 : 50,
      minPoolSize: isServerless ? 1 : 5,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
      family: 4 // IPv4 to avoid DNS delay
    }).then((m) => {
      console.log(`MongoDB Connected [${m.connection.name}]: ${m.connection.host}`);
      return m.connection;
    });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    console.error(`Error connecting to MongoDB: ${error.message}`);
    // Do not crash local dev or serverless instances; let request middleware handle 503 cleanly
    if (process.env.NODE_ENV === 'production' && !isServerless) {
      process.exit(1);
    }
    throw error;
  }
};

export default connectDB;
