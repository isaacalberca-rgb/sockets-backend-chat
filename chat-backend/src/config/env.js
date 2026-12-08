import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatoria"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET debe tener al menos 32 caracteres"),
  CLIENT_ORIGIN: z
    .string()
    .url("CLIENT_ORIGIN debe ser una URL válida")
    .default("http://localhost:5173"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Configuración de entorno inválida:");
  console.error(result.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = result.data;
