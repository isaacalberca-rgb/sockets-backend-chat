import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { publicUserSelect } from "../utils/public-user.js";
import { messageSchema, paginationSchema, uuid } from "../validators/schemas.js";
import { requireMembership } from "./conversation.service.js";

export async function createMessage(senderId, input) {
  const data = messageSchema.parse(input);
  await requireMembership(senderId, data.conversationId);

  return prisma.message.create({
    data: {
      content: data.content,
      senderId,
      conversationId: data.conversationId,
    },
    include: {
      sender: { select: publicUserSelect },
    },
  });
}

export async function listMessages(userId, conversationId, query = {}) {
  if (!uuid.safeParse(conversationId).success) {
    throw new HttpError(400, "Identificador de conversación inválido");
  }

  const { limit, before } = paginationSchema.parse(query);
  await requireMembership(userId, conversationId);

  let cursor;
  if (before) {
    const cursorMessage = await prisma.message.findUnique({
      where: { id: before },
      select: { id: true, conversationId: true },
    });

    if (!cursorMessage || cursorMessage.conversationId !== conversationId) {
      throw new HttpError(
        400,
        "El cursor de paginación no pertenece a esta conversación",
      );
    }

    cursor = { id: before };
  }

  const rows = await prisma.message.findMany({
    where: { conversationId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { sender: { select: publicUserSelect } },
    take: limit + 1,
    ...(cursor ? { cursor, skip: 1 } : {}),
  });

  const hasMore = rows.length > limit;
  const messages = rows.slice(0, limit).reverse();

  return {
    messages,
    nextCursor: hasMore ? messages[0].id : null,
  };
}
