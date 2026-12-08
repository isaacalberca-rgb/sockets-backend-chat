import { prisma } from "../config/prisma.js";
import { publicUserSelect } from "../utils/public-user.js";

export async function listUsers(currentUserId) {
  return prisma.user.findMany({
    where: { id: { not: currentUserId } },
    select: publicUserSelect,
    orderBy: { name: "asc" },
    take: 50,
  });
}
