import {
  createConversation,
  listConversations,
} from "../services/conversation.service.js";
import { createMessage, listMessages } from "../services/message.service.js";
import { broadcastMessage } from "../sockets/chat.socket.js";
import { HttpError } from "../utils/http-error.js";
import {
  conversationSchema,
  messageBodySchema,
  uuid,
} from "../validators/schemas.js";

function parseConversationId(params) {
  const parsed = uuid.safeParse(params.id);
  if (!parsed.success) {
    throw new HttpError(400, "Identificador de conversación inválido");
  }
  return parsed.data;
}

export async function create(req, res) {
  const data = conversationSchema.parse(req.body);
  const conversation = await createConversation(req.userId, data);
  res.status(201).json(conversation);
}

export async function index(req, res) {
  const conversations = await listConversations(req.userId);
  res.json(conversations);
}

export async function history(req, res) {
  const conversationId = parseConversationId(req.params);
  const result = await listMessages(req.userId, conversationId, req.query);
  res.json(result);
}

export async function send(req, res) {
  const conversationId = parseConversationId(req.params);
  const { content } = messageBodySchema.parse(req.body);

  const message = await createMessage(req.userId, {
    conversationId,
    content,
  });

  const io = req.app.get("io");
  if (io) {
    try {
      await broadcastMessage(io, message);
    } catch (error) {
      console.error("Falló la emisión del mensaje", error);
    }
  }

  res.status(201).json(message);
}
