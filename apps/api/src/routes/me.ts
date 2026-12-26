import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireAuth } from "../plugins/requireAuth.js";

export const meRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/push-token",
    { preHandler: requireAuth },
    async (req) => {
      const { userId } = req as AuthedRequest;
      const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
      await prisma.user.update({ where: { id: userId }, data: { pushToken: token } });
      return { ok: true };
    },
  );
};