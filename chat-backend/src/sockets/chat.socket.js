import { prisma } from "../config/prisma.js";
import { createMessage } from "../services/message.service.js";
import { getMemberIds } from "../services/conversation.service.js";
import { HttpError } from "../utils/http-error.js";
import { verifyToken } from "../utils/jwt.js";

export async function broadcastMessage(io, message) {
  const memberIds = await getMemberIds(message.conversationId);
  const rooms = memberIds.map((userId) => `user:${userId}`);
  io.to(rooms).emit("message:new", message);
}

export function configureChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Autenticación requerida"));
      }

      const payload = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true },
      });

      if (!user) {
        return next(new Error("Usuario no válido"));
      }

      socket.data.userId = user.id;
      socket.data.tokenExpiresAt = Number(payload.exp) * 1000;
      next();
    } catch {
      next(new Error("Token inválido o expirado"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    socket.join(`user:${userId}`);

    const remaining = Math.max(0, socket.data.tokenExpiresAt - Date.now());
    const expiryTimer = setTimeout(() => socket.disconnect(true), remaining);

    socket.on("message:send", async (data, callback) => {
      const reply = typeof callback === "function" ? callback : () => {};

      try {
        if (socket.data.tokenExpiresAt <= Date.now()) {
          throw new HttpError(401, "Token expirado");
        }

        const message = await createMessage(userId, data);

        try {
          await broadcastMessage(io, message);
        } catch (error) {
          console.error("Falló la emisión", error);
        }

        reply({ ok: true, message });
      } catch (error) {
        if (error instanceof HttpError) {
          reply({ ok: false, error: error.message });
        } else {
          console.error("Error en message:send", error);
          reply({ ok: false, error: "No se pudo enviar el mensaje" });
        }
      }
    });

    socket.on("disconnect", () => {
      clearTimeout(expiryTimer);
    });
  });
}
