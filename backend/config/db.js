const mongoose = require('mongoose');
const { env, assertRequiredEnv } = require('./env');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

async function connectDB(uriOverride) {
  const uri = uriOverride || (env.isTest ? env.mongoTestUri : env.mongoUri);

  if (!uri) {
    assertRequiredEnv([env.isTest ? 'mongoTestUri' : 'mongoUri']);
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  if (!env.isTest) {
    console.log(
      `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
    );
  }

  return connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

function getDBStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, disconnectDB, getDBStatus };
