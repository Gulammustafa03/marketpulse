const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./env');

let ioInstance = null;

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required for real-time notifications.'));
    }
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.userId = decoded.sub;
      socket.userRole = decoded.role;
      return next();
    } catch {
      return next(new Error('Invalid authentication token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
    if (socket.userRole) {
      socket.join(`role:${socket.userRole}`);
    }
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

module.exports = { initSocket, getIO };
