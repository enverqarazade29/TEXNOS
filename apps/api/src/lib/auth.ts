import type { FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";
import type { UserRole } from "@prisma/client";

export type JwtPayload = { sub: string; role: UserRole };

export function signToken(payload: JwtPayload): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET təyin edilməyib");
  return jwt.sign(payload, secret, { expiresIn: "30d" });
}

export function verifyToken(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET təyin edilməyib");
  return jwt.verify(token, secret) as JwtPayload;
}

export function getBearerToken(req: FastifyRequest): string | null {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  return h.slice(7);
}