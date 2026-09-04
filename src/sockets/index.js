const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/tokens');
const userRepository = require('../repositories/UserRepository');
const logger = require('../utils/logger');

let io = null;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          process.env.NODE_ENV === 'development' ||
          origin.startsWith('http://localhost') ||
          origin.startsWith('http://127.0.0.1') ||
          origin.startsWith('http://192.168.')
        ) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) return next(new Error('Authentication required'));

      const decoded = verifyAccessToken(token);
      const user = await userRepository.findById(decoded.id, { lean: true });
      if (!user || !user.isActive) return next(new Error('Unauthorized'));

      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    logger.info(`Socket connected: ${user.name} (${user.role}) [${socket.id}]`);

    // Join personal room
    socket.join(`user_${user._id}`);

    // Join role rooms (admins)
    if (['super_admin', 'admin', 'call_center', 'supervisor'].includes(user.role)) {
      socket.join('admins');
    }

    // Join chat room
    socket.on('join_chat', (chatId) => {
      socket.join(`chat_${chatId}`);
      logger.debug(`${user.name} joined chat ${chatId}`);
    });

    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat_${chatId}`);
    });

    // Typing indicator
    socket.on('typing', ({ chatId, isTyping }) => {
      socket.to(`chat_${chatId}`).emit('user_typing', {
        userId: user._id,
        name: user.name,
        isTyping,
      });
    });

    // Employee location update
    socket.on('update_location', async ({ longitude, latitude, orderId }) => {
      if (user.role !== 'employee') return;

      const Employee = require('../models/Employee');
      await Employee.findOneAndUpdate(
        { user: user._id },
        {
          'currentLocation.coordinates': [longitude, latitude],
          'currentLocation.updatedAt': new Date(),
        }
      );

      if (orderId) {
        socket.to(`order_${orderId}`).emit('employee_location', {
          employeeId: user._id,
          longitude,
          latitude,
          timestamp: new Date(),
        });
      }
    });

    // Join order tracking room
    socket.on('track_order', (orderId) => {
      socket.join(`order_${orderId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${user.name} — ${reason}`);
    });

    socket.on('error', (err) => {
      logger.error(`Socket error for ${user.name}:`, err.message);
    });
  });

  logger.info('✅ Socket.io initialized');
  return io;
};

const getIo = () => io;

module.exports = { initSocket, getIo };
