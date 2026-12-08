import { z } from "zod";

export const uuid = z.string().uuid("Identificador inválido");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre no puede superar 100 caracteres"),
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "La contraseña no puede superar 72 bytes",
    ),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export const conversationSchema = z.object({
  title: z
    .string()
    .trim()
    .max(120, "El título no puede superar 120 caracteres")
    .optional(),
  memberIds: z.array(uuid).min(1, "Debes indicar al menos otro participante"),
});

export const messageSchema = z.object({
  conversationId: uuid,
  content: z
    .string()
    .trim()
    .min(1, "El mensaje no puede estar vacío")
    .max(4000, "El mensaje no puede superar 4000 caracteres"),
});

export const messageBodySchema = messageSchema.pick({ content: true });

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: uuid.optional(),
});
