const registerRoomSocket = require('./roomSocket');
const registerLudoSocket = require('./ludoSocket');
const registerSnakeSocket = require('./snakeSocket');
const registerTicTacToeSocket = require('./tictactoeSocket');

const registerSockets = (io) => {
  io.on('connection', (socket) => {
    registerRoomSocket(io, socket);
    registerLudoSocket(io, socket);
    registerSnakeSocket(io, socket);
    registerTicTacToeSocket(io, socket);

    socket.on('disconnect', () => {
      // Disconnection handling can be extended for reconnect logic.
    });
  });
};

module.exports = registerSockets;
