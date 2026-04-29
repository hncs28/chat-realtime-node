import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import app from './app.js';
import { connectDB } from './config/db.js';
import { getNumberUnseenMessagesService } from './modules/message/message.service.js';
import { setIO } from './socket.js';

const PORT = process.env.PORT || 3000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});
setIO(io);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_user_room', (userId) => {
    if (!userId) return;
    socket.join(`user:${userId}`);
  });

  socket.on('join_conversation', (conversationId) => {
    if (!conversationId) return;
    socket.join(`conversation:${conversationId}`);
  });

  socket.on('check_unread_messages', async ({ conversationId, userId } = {}, ack) => {
    if (!conversationId || !userId) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'conversationId_and_userId_required' });
      }
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId) || !mongoose.Types.ObjectId.isValid(userId)) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'invalid_id' });
      }
      return;
    }

    const unseenCount = await getNumberUnseenMessagesService({ conversationId, viewerId: userId });
    if (typeof unseenCount !== 'number') {
      if (typeof ack === 'function') {
        ack({ ok: false, error: unseenCount.error ?? 'unable_to_get_unread_count' });
      }
      return;
    }

    const payload = { ok: true, conversationId, unseenCount };
    if (typeof ack === 'function') {
      ack(payload);
      return;
    }

    socket.emit('unread_messages_count', payload);
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

await connectDB();

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});