import { HttpError } from "../utils/http-error.js";
import { verifyToken } from "../utils/jwt.js";

export function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw new HttpError(401, "Token ausente o inválido");
    }

    const payload = verifyToken(token);
    req.userId = payload.sub;
    next();
  } catch (error) {
    if (error instanceof HttpError) {
      return next(error);
    }
    next(new HttpError(401, "Token inválido o expirado"));
  }
}
