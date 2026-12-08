import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { createToken } from "../utils/jwt.js";
import { publicUserSelect } from "../utils/public-user.js";

export async function registerUser({ name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new HttpError(409, "El correo ya está registrado");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      select: publicUserSelect,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      throw new HttpError(409, "El correo ya está registrado");
    }
    throw error;
  }

  return { user, token: createToken(user.id) };
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new HttpError(401, "Credenciales inválidas");
  }

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) {
    throw new HttpError(401, "Credenciales inválidas");
  }

  const publicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
  };

  return { user: publicUser, token: createToken(user.id) };
}
