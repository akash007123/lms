import { io, Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

export function connectSocket(token: string, name: string): Socket {
  if (socketInstance && socketInstance.connected) {
    return socketInstance;
  }
  if (socketInstance) {
    socketInstance.disconnect();
  }
  socketInstance = io({
    path: '/socket.io',
    auth: { token, name },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
  });
  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
