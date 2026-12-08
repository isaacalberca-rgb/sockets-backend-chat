import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const EXPIRES_IN = "8h";

export function createToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: EXPIRES_IN,
  });
}

export function verifyToken(token) {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
  });

  if (typeof payload === "string" || !payload.sub) {
    throw new Error("Token sin sujeto");
  }

  return payload;
}
