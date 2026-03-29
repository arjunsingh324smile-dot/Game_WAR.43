const mongoose = require('mongoose');

const roomPlayerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    socketId: {
      type: String,
      default: null,
    },
    symbol: {
      type: String,
      enum: ['X', 'O'],
      default: null,
    },
    ready: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    inviteToken: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    gameType: {
      type: String,
      enum: ['tictactoe', 'ludo', 'snake', 'chess', 'rockpaper', 'tigergoat'],
      required: true,
    },
    mode: {
      type: String,
      enum: ['local', 'ai', 'online'],
      default: 'online',
    },
    entryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    commissionPercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ['waiting', 'active', 'finished', 'cancelled'],
      default: 'waiting',
    },
    maxPlayers: {
      type: Number,
      default: 2,
    },
    players: [roomPlayerSchema],
    prizePool: {
      type: Number,
      default: 0,
    },
    winnerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);
