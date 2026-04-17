const mongoose = require('mongoose');

const gameConfigSchema = new mongoose.Schema(
  {
    gameType: {
      type: String,
      enum: ['tictactoe', 'ludo', 'snake', 'chess', 'rockpaper', 'tigergoat'],
      required: true,
      unique: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    minEntryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxEntryFee: {
      type: Number,
      default: 1000,
      min: 0,
    },
    defaultCommissionPercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },
    aiEnabled: {
      type: Boolean,
      default: true,
    },
    localModeEnabled: {
      type: Boolean,
      default: true,
    },
    onlineModeEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GameConfig', gameConfigSchema);
