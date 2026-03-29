require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDb = require('./config/db');
const configureSocket = require('./config/socket');

const PORT = Number(process.env.PORT || 5000);
const FRONTEND_ONLY_MODE = String(process.env.FRONTEND_ONLY_MODE || 'false').toLowerCase() === 'true';

const startServer = async () => {
  let dbConnected = false;

  try {
    await connectDb();
    dbConnected = true;
  } catch (error) {
    if (!FRONTEND_ONLY_MODE) {
      throw error;
    }

    // eslint-disable-next-line no-console
    console.warn('MongoDB unavailable. Starting in FRONTEND_ONLY_MODE with API/game limits.');
  }

  const server = http.createServer(app);
  configureSocket(server);

  server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(
      `Game Hub API running at http://localhost:${PORT} (${dbConnected ? 'db-connected' : 'frontend-only-mode'})`
    );
  });
};

startServer().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server:', error);
  process.exit(1);
});
