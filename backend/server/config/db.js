const mongoose = require('mongoose');

let isMongoListenersBound = false;

const bindMongoListeners = () => {
  if (isMongoListenersBound) {
    return;
  }

  mongoose.connection.on('connected', () => {
    // eslint-disable-next-line no-console
    console.log('MongoDB connected');
  });

  mongoose.connection.on('disconnected', () => {
    // eslint-disable-next-line no-console
    console.warn('MongoDB disconnected');
  });

  mongoose.connection.on('error', (error) => {
    // eslint-disable-next-line no-console
    console.error('MongoDB connection error:', error.message);
  });

  isMongoListenersBound = true;
};

const connectDb = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  bindMongoListeners();

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(mongoUri, {
    autoIndex: true,
    serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS || 10000),
    socketTimeoutMS: Number(process.env.MONGO_SOCKET_TIMEOUT_MS || 45000),
    maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE || 20),
  });

  return mongoose.connection;
};

module.exports = connectDb;
