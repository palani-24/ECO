import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from './jwt.js';
import { corsOriginCallback } from './cors.js';

let io = null;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: corsOriginCallback,
      methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        socket.userId = null;
        socket.userRole = 'guest';
        return next();
      }

      const decoded = jwt.verify(token, getJwtSecret());
      // Reset/password tokens must never open an authenticated socket.
      if (decoded.typ && decoded.typ !== 'access') {
        socket.userId = null;
        socket.userRole = 'guest';
        return next();
      }

      const user = await User.findById(decoded.id).select('_id name email role');

      if (user) {
        socket.userId = user._id.toString();
        socket.userRole = user.role;
        socket.userName = user.name;
      }
      next();
    } catch (err) {
      console.log('[Socket Auth Note]: Token unverified or expired for socket', socket.id);
      socket.userId = null;
      socket.userRole = 'guest';
      next();
    }
  });

  io.on('connection', (socket) => {
    const userTag = socket.userId ? `${socket.userName} (${socket.userRole} ID: ${socket.userId})` : 'Guest User';
    console.log(`[Socket Connected] ID: ${socket.id} | ${userTag}`);

    // Rooms this socket is entitled to join. Arbitrary client-supplied room
    // names are rejected so a user cannot eavesdrop on another user's feed.
    const allowedRooms = new Set();

    // Join room channels if authenticated
    if (socket.userId) {
      socket.join(`user_${socket.userId}`);
      allowedRooms.add(`user_${socket.userId}`);

      if (socket.userRole === 'driver') {
        socket.join('drivers');
        socket.join(`driver_${socket.userId}`);
        allowedRooms.add('drivers');
        allowedRooms.add(`driver_${socket.userId}`);
      } else if (socket.userRole === 'admin') {
        socket.join('admin');
        allowedRooms.add('admin');
      } else {
        socket.join('users');
        allowedRooms.add('users');
      }

      socket.emit('socket:ready', {
        status: 'connected',
        userId: socket.userId,
        role: socket.userRole
      });
    }

    // Custom Room Handlers (restricted to entitled rooms)
    socket.on('join_room', (roomName) => {
      if (typeof roomName === 'string' && allowedRooms.has(roomName)) {
        socket.join(roomName);
      }
    });

    socket.on('leave_room', (roomName) => {
      if (typeof roomName === 'string' && allowedRooms.has(roomName)) {
        socket.leave(roomName);
      }
    });

    // Real-Time Chat Typing Indicator (authenticated clients only)
    socket.on('support:typing', (data) => {
      if (!data || !socket.userId) return;

      if (socket.userRole === 'admin') {
        const targetUserId = typeof data.userId === 'string' ? data.userId : null;
        if (targetUserId) {
          io.to(`user_${targetUserId}`).emit('support:admin_typing', data);
        }
      } else {
        io.to('admin').emit('support:user_typing', {
          ...data,
          userId: socket.userId,
          userName: socket.userName,
          role: socket.userRole
        });
      }
    });

    // Pickup chat relay. The client supplies the recipient; the message is
    // relayed to that user's private room and echoed back to the sender.
    socket.on('chat:send', (data) => {
      if (!socket.userId || !data || typeof data !== 'object') return;
      const message = typeof data.message === 'string' ? data.message.slice(0, 2000) : '';
      if (!message) return;

      const targetUserId = typeof data.targetUserId === 'string' ? data.targetUserId : null;
      const payload = {
        pickupId: data.pickupId,
        message,
        fromUserId: socket.userId,
        fromName: socket.userName || 'EcoReward',
        createdAt: new Date().toISOString()
      };

      socket.emit('chat:sent', payload);
      if (targetUserId) {
        io.to(`user_${targetUserId}`).emit('chat:message', payload);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket Disconnected] ID: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  return io;
};

export const emitToUser = (userId, event, data) => {
  if (io && userId) {
    io.to(`user_${userId.toString()}`).emit(event, data);
  }
};

export const emitToRole = (role, event, data) => {
  if (io && role) {
    io.to(role).emit(event, data);
  }
};

export const broadcastEvent = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};
