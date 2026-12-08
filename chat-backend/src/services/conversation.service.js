import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { publicUserSelect } from "../utils/public-user.js";
import { uuid } from "../validators/schemas.js";

function assertConversationId(conversationId) {
  if (!uuid.safeParse(conversationId).success) {
    throw new HttpError(400, "Identificador de conversación inválido");
  }
}

export async function createConversation(userId, { title, memberIds }) {
  const uniqueIds = [...new Set([userId, ...memberIds])];

  if (uniqueIds.length < 2) {
    throw new HttpError(
      400,
      "La conversación necesita al menos dos participantes distintos",
    );
  }

  const users = await prisma.user.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true },
  });

  if (users.length !== uniqueIds.length) {
    throw new HttpError(400, "Uno o más participantes no existen");
  }

  return prisma.conversation.create({
    data: {
      title: title?.trim() ? title.trim() : null,
      members: {
        create: uniqueIds.map((id) => ({ userId: id })),
      },
    },
    include: {
      members: { include: { user: { select: publicUserSelect } } },
    },
  });
}

export async function listConversations(userId) {
  return prisma.conversation.findMany({
    where: { members: { some: { userId } } },
    orderBy: { createdAt: "desc" },
    include: {
      members: { include: { user: { select: publicUserSelect } } },
    },
  });
}

export async function requireMembership(userId, conversationId) {
  assertConversationId(conversationId);

  const member = await prisma.conversationMember.findUnique({
    where: {
      userId_conversationId: { userId, conversationId },
    },
  });

  if (!member) {
    throw new HttpError(403, "No perteneces a esta conversación");
  }

  return member;
}

export async function getMemberIds(conversationId) {
  const members = await prisma.conversationMember.findMany({
    where: { conversationId },
    select: { userId: true },
  });

  return members.map((member) => member.userId);
}
