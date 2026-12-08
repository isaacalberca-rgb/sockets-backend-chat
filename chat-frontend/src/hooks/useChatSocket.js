import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { BACKEND_URL } from "../services/api.js";

export function useChatSocket(token, onMessage) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    const socket = io(BACKEND_URL, { auth: { token }, autoConnect: false });
    socketRef.current = socket;

    function onConnect() {
      setConnected(true);
      setConnectionError("");
      setConnectionCount((count) => count + 1);
    }
    function onDisconnect() {
      setConnected(false);
    }
    function onError(error) {
      setConnectionError(error.message);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    socket.on("message:new", onMessage);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
      socket.off("message:new", onMessage);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, onMessage]);

  function send(conversationId, content) {
    const socket = socketRef.current;
    if (!socket?.connected) {
      return Promise.reject(new Error("El chat está desconectado."));
    }

    return new Promise((resolve, reject) => {
      socket.timeout(5000).emit(
        "message:send",
        { conversationId, content },
        (err, result) => {
          if (err) {
            reject(
              new Error(
                "No llegó la confirmación. Reabre el chat o recarga para consultar el historial antes de reenviar.",
              ),
            );
          } else if (!result?.ok || !result.message) {
            reject(new Error(result?.error || "El servidor rechazó el mensaje."));
          } else {
            resolve(result.message);
          }
        },
      );
    });
  }

  return { connected, connectionError, connectionCount, send };
}
