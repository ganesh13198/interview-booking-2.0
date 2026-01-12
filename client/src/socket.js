// src/socket.js
import { io } from "socket.io-client";

let socket;

export function getSocket() {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL, {
      path: import.meta.env.VITE_SOCKET_PATH,
      transports: ["websocket"],
      autoConnect: true,
    });
  }
  return socket;
}
