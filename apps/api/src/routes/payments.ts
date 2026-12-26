import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireAuth } from "../plugins/requireAuth.js";

/**
 * Kart ödənişi — hazırda MOCK (test).
 * Real bank inteqrasiyası üçün bu endpoint provider əvəz edəcək.
 */
export const paymentRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/card/confirm",
    { preHandler: requireAuth },
    async (req, reply) => {
      const { userId } = req as AuthedRequest;
      const body = z
        .object({
          orderId: z.string(),
          cardNumber: z.string().regex(/^\d{16}$/),
          expiry: z.string().regex(/^\d{2}\/\d{2}$/),
          cvc: z.string().regex(/^\d{3}$/),
        })
        .parse(req.body);

      const order = await prisma.order.findFirst({
        where: { id: body.orderId, customerId: userId, paymentMethod: PaymentMethod.CARD },
      });
      if (!order) return reply.code(404).send({ error: "Sifariş tapılmadı" });

      if (body.cardNumber === "4000000000000002") {
        await prisma.order.update({
          where: { id: order.id },
          data: { paymentStatus: PaymentStatus.FAILED },
        });
        return reply.code(402).send({ error: "Kart rədd edildi (test)" });
      }

      const last4 = body.cardNumber.slice(-4);
      await prisma.$transaction([
        prisma.paymentRecord.upsert({
          where: { orderId: order.id },
          create: {
            orderId: order.id,
            provider: "MOCK_CARD",
            status: PaymentStatus.PAID,
            last4,
          },
          update: { status: PaymentStatus.PAID, last4 },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: { paymentStatus: PaymentStatus.PAID },
        }),
      ]);

      return { ok: true, last4 };
    },
  );
};