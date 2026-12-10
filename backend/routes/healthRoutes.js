const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  res.status(200).json({
    success: true,
    service: 'MarketPulse API',
    module: 'Module 8 — Task Management & Real-Time Notifications',
    timestamp: new Date().toISOString(),
    database: {
      status: DB_STATES[readyState] || 'unknown',
      name: mongoose.connection.name || null,
    },
    collectionsConfigured: 9,
  });
});

module.exports = router;
