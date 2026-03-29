const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const registerSockets = require('../sockets');

const configureSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || '*',
      methods: ['GET', 'POST'],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      socket.user = { id: null, role: 'guest', username: 'Guest' };
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = {
        id: decoded.id,
        role: decoded.role,
        username: decoded.username,
      };
      return next();
    } catch (error) {
      return next(new Error('Unauthorized socket connection'));
    }
  });

  registerSockets(io);

  return io;
};

module.exports = configureSocket;
