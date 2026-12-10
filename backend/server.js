const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const { initSocket } = require('./config/socket');
require('./models');

async function startServer() {
  await connectDB();

  const server = http.createServer(app);
  initSocket(server);
  server.listen(env.port, () => {
    console.log(`[MarketPulse API] Running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
  });

  const shutdown = (signal) => {
    console.log(`[MarketPulse API] Received ${signal}. Closing server...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
