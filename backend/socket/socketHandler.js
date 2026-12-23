import { verifyToken } from '../utils/security.js';
import { createEntity, listEntities } from '../db/store.js';
import { parseCookies, SESSION_COOKIE } from '../middleware/auth.js';

const channelPresence = new Map(); // channelId -> Map<socketId, userInfo>

function getPresenceList(channelId) {
  const map = channelPresence.get(channelId);
  if (!map) return [];
  return Array.from(map.values());
}

export function attachSocketHandlers(io) {
  io.use((socket, next) => {
    const cookies = parseCookies(socket.handshake.headers?.cookie);
    const token = socket.handshake.auth?.token || cookies[SESSION_COOKIE] || '';
    const decoded = verifyToken(token);
    if (!decoded || !decoded.sub) {
      return next(new Error('Unauthorized WebSocket connection'));
    }
    socket.data.user = {
      id: decoded.sub,
      role: decoded.role,
      institutionId: decoded.institutionId,
      name: socket.handshake.auth?.name || 'User',
    };
    next();
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    socket.join(`inst:${user.institutionId}`);

    socket.on('channel:join', async ({ channelId = 'general' }) => {
      const safeChannel = String(channelId).replace(/[^a-zA-Z0-9_-]/g, '');
      const room = `chan:${user.institutionId}:${safeChannel}`;
      socket.join(room);

      if (!channelPresence.has(room)) channelPresence.set(room, new Map());
      channelPresence.get(room).set(socket.id, {
        id: user.id,
        name: user.name,
        role: user.role,
      });

      io.to(room).emit('presence:update', {
        channelId: safeChannel,
        users: getPresenceList(room),
      });

      const history = await listEntities('messages', user.institutionId, { limit: 100 });
      const channelMessages = history.items
        .filter((m) => m.channelId === safeChannel)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      socket.emit('channel:history', { channelId: safeChannel, messages: channelMessages });
    });

    socket.on('channel:message', async ({ channelId = 'general', text }) => {
      const trimmed = String(text || '').trim().slice(0, 2000);
      if (!trimmed) return;
      const safeChannel = String(channelId).replace(/[^a-zA-Z0-9_-]/g, '');
      const room = `chan:${user.institutionId}:${safeChannel}`;

      const saved = await createEntity('messages', user.institutionId, {
        channelId: safeChannel,
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        text: trimmed,
        createdAt: new Date().toISOString(),
      });

      io.to(room).emit('channel:message:new', saved);
    });

    socket.on('classroom:handraise', ({ sessionId, raised }) => {
      const room = `chan:${user.institutionId}:live_${String(sessionId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
      io.to(room).emit('classroom:handraise:update', {
        userId: user.id,
        name: user.name,
        raised: Boolean(raised),
      });
    });

    socket.on('classroom:notes:update', ({ sessionId, text }) => {
      const room = `chan:${user.institutionId}:live_${String(sessionId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
      socket.to(room).emit('classroom:notes:sync', {
        text: String(text || '').slice(0, 8000),
        updatedBy: user.name,
      });
    });

    socket.on('disconnect', () => {
      for (const [room, members] of channelPresence.entries()) {
        if (members.delete(socket.id)) {
          const channelId = room.split(':').pop();
          io.to(room).emit('presence:update', {
            channelId,
            users: getPresenceList(room),
          });
        }
      }
    });
  });
}
