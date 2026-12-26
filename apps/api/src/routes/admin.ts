import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { OrderStatus, PromoType } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireRoles } from "../plugins/requireAuth.js";
import { processRefund } from "../services/settlement.js";
import { assignCourierOffer } from "../services/courierOffer.js";
import { auditLog } from "../services/audit.js";
import { transitionOrder } from "../services/orderFlow.js";
import { penaltyRestaurantCancel } from "../services/settlement.js";

export const adminRoutes: FastifyPluginAsync = async (app) => {
  const guard = { preHandler: requireRoles("ADMIN") };

  app.get("/dashboard", guard, async () => {
    const [orders, restaurants, couriers, customers] = await Promise.all([
      prisma.order.count(),
      prisma.restaurant.count({ where: { isActive: true } }),
      prisma.courier.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
    ]);
    const revenue = await prisma.order.aggregate({
      where: { status: "DELIVERED" },
      _sum: { totalAzn: true, commissionAzn: true },
    });
    const platformCommission = await prisma.ledgerEntry.aggregate({
      where: { account: "PLATFORM", kind: "ORDER_COMMISSION" },
      _sum: { amountAzn: true },
    });
    return {
      orders,
      activeRestaurants: restaurants,
      activeCouriers: couriers,
      customers,
      deliveredRevenueAzn: revenue._sum.totalAzn,
      commissionBookedAzn: platformCommission._sum.amountAzn,
    };
  });

  app.get("/finance/restaurants", guard, async () => {
    const rows = await prisma.restaurant.findMany({
      include: { balance: true, owner: { select: { fullName: true, phone: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      commissionRate: r.commission,
      balanceAzn: r.balance?.balanceAzn ?? 0,
      owner: r.owner,
      /** Mənfi balans = platformaya borc */
    }));
  });

  app.get("/finance/couriers", guard, async () => {
    const rows = await prisma.courier.findMany({
      include: { balance: true, user: { select: { fullName: true, phone: true } } },
    });
    return rows.map((c) => ({
      id: c.id,
      user: c.user,
      balanceAzn: c.balance?.balanceAzn ?? 0,
    }));
  });

  app.get("/complaints", guard, async () => {
    return prisma.complaint.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        order: { select: { id: true, totalAzn: true, status: true } },
        customer: { select: { fullName: true, phone: true } },
      },
    });
  });

  app.patch("/complaints/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const body = z
      .object({
        status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "REFUNDED"]).optional(),
        adminReply: z.string().optional(),
      })
      .parse(req.body);
    return prisma.complaint.update({ where: { id }, data: body });
  });

  app.get("/refunds", guard, async () => {
    return prisma.refundRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: { order: { select: { id: true, customerId: true, totalAzn: true } } },
    });
  });

  app.post("/refunds/:orderId/approve", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    try {
      await processRefund(orderId, userId);
      return { ok: true };
    } catch {
      return reply.code(400).send({ error: "Geri ödəniş alınmadı" });
    }
  });

  app.get("/transfer-proofs", guard, async () => {
    return prisma.transferProof.findMany({
      where: { status: "PENDING" },
      include: { order: { select: { id: true, totalAzn: true, customerId: true } } },
    });
  });

  app.patch("/transfer-proofs/:orderId", guard, async (req) => {
    const { orderId } = req.params as { orderId: string };
    const { status, adminNote } = z
      .object({ status: z.enum(["APPROVED", "REJECTED"]), adminNote: z.string().optional() })
      .parse(req.body);

    const proof = await prisma.transferProof.update({
      where: { orderId },
      data: { status, adminNote, reviewedAt: new Date() },
    });
    if (status === "APPROVED") {
      await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: "PAID" },
      });
    }
    return proof;
  });

  app.post("/orders/:orderId/reassign-courier", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const { courierId } = z.object({ courierId: z.string().optional() }).parse(req.body);

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.status !== OrderStatus.READY) {
      return reply.code(400).send({ error: "Yalnız READY sifariş yenidən təyin olunur" });
    }

    await prisma.order.update({
      where: { id: orderId },
      data: {
        courierId: courierId ?? null,
        offeredCourierId: courierId ?? null,
        offerExpiresAt: courierId ? null : new Date(Date.now() + 60_000),
      },
    });
    if (!courierId) await assignCourierOffer(orderId);
    await auditLog({
      actorId: userId,
      action: "REASSIGN_COURIER",
      entityType: "Order",
      entityId: orderId,
      meta: { courierId },
    });
    return { ok: true };
  });

  app.post("/promos", guard, async (req) => {
    const body = z
      .object({
        code: z.string().min(3),
        type: z.nativeEnum(PromoType),
        valueAzn: z.number().positive(),
        maxUses: z.number().int().optional(),
        expiresAt: z.string().datetime().optional(),
      })
      .parse(req.body);
    return prisma.promoCode.create({
      data: {
        code: body.code.toUpperCase(),
        type: body.type,
        valueAzn: body.valueAzn,
        maxUses: body.maxUses,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
      },
    });
  });

  app.get("/promos", guard, async () => prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } }));

  app.get("/audit", guard, async (req) => {
    const limit = Number((req.query as { limit?: string }).limit ?? 100);
    return prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: Math.min(limit, 500) });
  });

  app.get("/restaurants", guard, async () => {
    return prisma.restaurant.findMany({
      orderBy: { name: "asc" },
      include: { owner: { select: { phone: true, fullName: true } }, balance: true },
    });
  });

  app.patch("/restaurants/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const body = z
      .object({ isActive: z.boolean().optional(), commission: z.number().min(0).max(0.5).optional() })
      .parse(req.body);
    return prisma.restaurant.update({ where: { id }, data: body });
  });

  app.get("/couriers", guard, async () => {
    return prisma.courier.findMany({
      include: { user: { select: { fullName: true, phone: true } }, balance: true },
    });
  });

  app.patch("/couriers/:id", guard, async (req) => {
    const { id } = req.params as { id: string };
    const body = z.object({ isActive: z.boolean() }).parse(req.body);
    return prisma.courier.update({ where: { id }, data: { isActive: body.isActive } });
  });

  app.post("/orders/:orderId/force-cancel", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const { reason, penaltyRestaurant } = z
      .object({ reason: z.string(), penaltyRestaurant: z.boolean().optional() })
      .parse(req.body);

    await transitionOrder({ orderId, to: OrderStatus.CANCELLED, cancelReason: reason });
    if (penaltyRestaurant) await penaltyRestaurantCancel(orderId, userId);
    await auditLog({ actorId: userId, action: "ADMIN_FORCE_CANCEL", entityType: "Order", entityId: orderId });
    return { ok: true };
  });
};