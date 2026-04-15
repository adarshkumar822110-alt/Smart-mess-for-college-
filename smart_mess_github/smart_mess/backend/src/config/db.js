const mongoose = require('mongoose');
const logger   = require('../utils/logger');

let _connecting = null; // cached promise so parallel requests don't open multiple connections

async function connectDB() {
  // Already connected — nothing to do
  if (mongoose.connection.readyState === 1) return;

  // Connection in progress — wait for it
  if (_connecting) return _connecting;

  const uri = (process.env.MONGO_URI || 'mongodb://localhost:27017/smart_mess').trim();

  mongoose.connection.on('connected',    ()    => logger.info('MongoDB connected'));
  mongoose.connection.on('disconnected', ()    => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('error',        (err) => logger.error('MongoDB error', { err }));

  _connecting = mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
    .finally(() => { _connecting = null; });

  return _connecting;
}

async function disconnectDB() {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}

module.exports = { connectDB, disconnectDB };

