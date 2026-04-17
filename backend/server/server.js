require('dotenv').config();

const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');
const connectDb = require('./config/db');
const configureSocket = require('./config/socket');

const PORT = Number(process.env.PORT || 5000);
const FRONTEND_ONLY_MODE = String(process.env.FRONTEND_ONLY_MODE || 'false').toLowerCase() === 'true';
const SHUTDOWN_TIMEOUT_MS = Number(process.env.SHUTDOWN_TIMEOUT_MS || 10000);
const PORT_FALLBACK_ATTEMPTS = Number(process.env.PORT_FALLBACK_ATTEMPTS || 20);

let server;
let isShuttingDown = false;

const closeMongoConnection = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.connection.close(false);
};

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  // eslint-disable-next-line no-console
  console.log(`Received ${signal}. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    // eslint-disable-next-line no-console
    console.error('Graceful shutdown timed out. Forcing process exit.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    if (server && server.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }

    await closeMongoConnection();
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (error) {
    clearTimeout(forceExitTimer);
    // eslint-disable-next-line no-console
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

const registerProcessHandlers = () => {
  process.on('SIGINT', () => {
    gracefulShutdown('SIGINT', 0);
  });

  process.on('SIGTERM', () => {
    gracefulShutdown('SIGTERM', 0);
  });

  process.on('unhandledRejection', (reason) => {
    // eslint-disable-next-line no-console
    console.error('Unhandled promise rejection:', reason);
    gracefulShutdown('unhandledRejection', 1);
  });

  process.on('uncaughtException', (error) => {
    // eslint-disable-next-line no-console
    console.error('Uncaught exception:', error);
    gracefulShutdown('uncaughtException', 1);
  });
};

const listenWithFallback = async (httpServer, startPort, attempts) => {
  const maxAttempts = Number.isFinite(attempts) && attempts > 0 ? attempts : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const currentPort = startPort + attempt;

    try {
      await new Promise((resolve, reject) => {
        const onError = (error) => {
          httpServer.off('listening', onListening);
          reject(error);
        };

        const onListening = () => {
          httpServer.off('error', onError);
          resolve();
        };

        httpServer.once('error', onError);
        httpServer.once('listening', onListening);
        httpServer.listen(currentPort);
      });

      return currentPort;
    } catch (error) {
      if (error.code !== 'EADDRINUSE' || attempt === maxAttempts - 1) {
        throw error;
      }

      // eslint-disable-next-line no-console
      console.warn(`Port ${currentPort} is busy. Retrying on ${currentPort + 1}...`);
    }
  }

  throw new Error('No available port found');
};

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

  server = http.createServer(app);
  server.keepAliveTimeout = Number(process.env.SERVER_KEEP_ALIVE_TIMEOUT_MS || 65000);
  server.headersTimeout = Number(process.env.SERVER_HEADERS_TIMEOUT_MS || 66000);
  server.requestTimeout = Number(process.env.SERVER_REQUEST_TIMEOUT_MS || 120000);

  configureSocket(server);

  const activePort = await listenWithFallback(server, PORT, PORT_FALLBACK_ATTEMPTS);

  // eslint-disable-next-line no-console
  console.log(
    `Game Hub API running at http://localhost:${activePort} (${dbConnected ? 'db-connected' : 'frontend-only-mode'})`
  );
};

registerProcessHandlers();

startServer().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server:', error);
  process.exit(1);
});
