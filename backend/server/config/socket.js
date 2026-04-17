const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const registerSockets = require('../sockets');

const configureSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || '*',
      methods: ['GET', 'POST'],
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      socket.user = { id: null, role: 'guest', username: 'Guest' };
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('isBlocked role username');
      if (user && user.isBlocked) {
        return next(new Error('Account is blocked'));
      }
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
