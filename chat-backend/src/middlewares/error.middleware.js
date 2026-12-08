import { ZodError } from "zod";
import { HttpError } from "../utils/http-error.js";

export function notFoundHandler(_req, _res, next) {
  next(new HttpError(404, "Ruta no encontrada"));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Datos inválidos",
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  if (error?.code === "P2002") {
    return res.status(409).json({ message: "El correo ya está registrado" });
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }

  console.error("Error interno:", error);
  return res.status(500).json({ message: "Error interno del servidor" });
}
