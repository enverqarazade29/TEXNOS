import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireAuth } from "../plugins/requireAuth.js";

export const reviewRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/orders/:orderId",
    { preHandler: requireAuth },
    async (req, reply) => {
      const { userId } = req as AuthedRequest;
      const { orderId } = req.params as { orderId: string };
      const body = z
        .object({
          rating: z.number().int().min(1).max(5),
          comment: z.string().max(500).optional(),
        })
        .parse(req.body);

      const order = await prisma.order.findFirst({
        where: { id: orderId, customerId: userId, status: OrderStatus.DELIVERED },
      });
      if (!order) return reply.code(400).send({ error: "Yalnız çatdırılmış sifarişə reytinq verilir" });

      const exists = await prisma.review.findUnique({ where: { orderId } });
      if (exists) return reply.code(409).send({ error: "Artıq qiymətləndirilib" });

      return prisma.review.create({
        data: {
          orderId,
          customerId: userId,
          restaurantId: order.restaurantId,
          rating: body.rating,
          comment: body.comment,
        },
      });
    },
  );
};

export async function restaurantRating(restaurantId: string) {
  const agg = await prisma.review.aggregate({
    where: { restaurantId },
    _avg: { rating: true },
    _count: { rating: true },
  });
  return {
    average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : null,
    count: agg._count.rating,
  };
}