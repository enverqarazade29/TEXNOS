import type { FastifyReply, FastifyRequest } from "fastify";
import type { UserRole } from "@prisma/client";
import { getBearerToken, verifyToken } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";

export type AuthedRequest = FastifyRequest & {
  userId: string;
  userRole: UserRole;
};

export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  const token = getBearerToken(req);
  if (!token) return reply.code(401).send({ error: "Giriş tələb olunur" });
  try {
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return reply.code(401).send({ error: "İstifadəçi tapılmadı" });
    (req as AuthedRequest).userId = user.id;
    (req as AuthedRequest).userRole = user.role;
  } catch {
    return reply.code(401).send({ error: "Token etibarsızdır" });
  }
}

export function requireRoles(...roles: UserRole[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    await requireAuth(req, reply);
    if (reply.sent) return;
    const role = (req as AuthedRequest).userRole;
    if (!roles.includes(role)) {
      return reply.code(403).send({ error: "Bu əməliyyat üçün icazə yoxdur" });
    }
  };
}