import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireAuth, requireRoles } from "../plugins/requireAuth.js";
import { transitionOrder } from "../services/orderFlow.js";
import { auditLog } from "../services/audit.js";
import { penaltyRestaurantCancel } from "../services/settlement.js";

export const customerRoutes: FastifyPluginAsync = async (app) => {
  const customer = { preHandler: requireRoles("CUSTOMER", "ADMIN") };

  app.get("/addresses", customer, async (req) => {
    const { userId } = req as AuthedRequest;
    return prisma.address.findMany({ where: { userId }, orderBy: { isDefault: "desc" } });
  });

  app.post("/addresses", customer, async (req) => {
    const { userId } = req as AuthedRequest;
    const body = z
      .object({
        label: z.string().optional(),
        line: z.string().min(5),
        lat: z.number().optional(),
        lng: z.number().optional(),
        isDefault: z.boolean().optional(),
      })
      .parse(req.body);

    if (body.isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    return prisma.address.create({ data: { userId, ...body } });
  });

  app.patch("/addresses/:id", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { id } = req.params as { id: string };
    const body = z
      .object({
        label: z.string().optional(),
        line: z.string().min(5).optional(),
        lat: z.number().optional(),
        lng: z.number().optional(),
        isDefault: z.boolean().optional(),
      })
      .parse(req.body);

    const addr = await prisma.address.findFirst({ where: { id, userId } });
    if (!addr) return reply.code(404).send({ error: "Tapılmadı" });
    if (body.isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    return prisma.address.update({ where: { id }, data: body });
  });

  app.delete("/addresses/:id", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { id } = req.params as { id: string };
    const addr = await prisma.address.findFirst({ where: { id, userId } });
    if (!addr) return reply.code(404).send({ error: "Tapılmadı" });
    await prisma.address.delete({ where: { id } });
    return { ok: true };
  });

  app.get("/favorites", customer, async (req) => {
    const { userId } = req as AuthedRequest;
    const favs = await prisma.favoriteRestaurant.findMany({
      where: { userId },
      include: { restaurant: { select: { id: true, name: true, imageUrl: true, address: true } } },
    });
    return favs.map((f) => f.restaurant);
  });

  app.post("/favorites/:restaurantId", customer, async (req) => {
    const { userId } = req as AuthedRequest;
    const { restaurantId } = req.params as { restaurantId: string };
    await prisma.favoriteRestaurant.upsert({
      where: { userId_restaurantId: { userId, restaurantId } },
      create: { userId, restaurantId },
      update: {},
    });
    return { ok: true };
  });

  app.delete("/favorites/:restaurantId", customer, async (req) => {
    const { userId } = req as AuthedRequest;
    const { restaurantId } = req.params as { restaurantId: string };
    await prisma.favoriteRestaurant.deleteMany({ where: { userId, restaurantId } });
    return { ok: true };
  });

  app.get("/search", customer, async (req) => {
    const q = ((req.query as { q?: string }).q ?? "").trim();
    if (q.length < 2) return { restaurants: [], items: [] };

    const restaurants = await prisma.restaurant.findMany({
      where: {
        isActive: true,
        isTemporarilyClosed: false,
        OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }],
      },
      take: 15,
    });

    const items = await prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        name: { contains: q, mode: "insensitive" },
        category: { restaurant: { isActive: true, isTemporarilyClosed: false } },
      },
      take: 20,
      include: { category: { include: { restaurant: { select: { id: true, name: true } } } } },
    });

    return { restaurants, items };
  });

  app.post("/orders/:orderId/cancel", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const { reason } = z.object({ reason: z.string().min(3) }).parse(req.body);

    const order = await prisma.order.findFirst({ where: { id: orderId, customerId: userId } });
    if (!order) return reply.code(404).send({ error: "Tapılmadı" });

    if (order.status !== OrderStatus.PENDING) {
      return reply.code(400).send({
        error: "Yalnız gözləyən sifariş ləğv oluna bilər. Qəbuldan sonra adminə müraciət edin.",
      });
    }

    await transitionOrder({
      orderId,
      to: OrderStatus.CANCELLED,
      cancelReason: reason,
      message: `Müştəri ləğv: ${reason}`,
    });
    await prisma.order.update({ where: { id: orderId }, data: { cancelledBy: userId } });
    await auditLog({ actorId: userId, action: "CUSTOMER_CANCEL", entityType: "Order", entityId: orderId });
    return { ok: true };
  });

  app.post("/orders/:orderId/complaint", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const { message } = z.object({ message: z.string().min(10) }).parse(req.body);

    const order = await prisma.order.findFirst({ where: { id: orderId, customerId: userId } });
    if (!order) return reply.code(404).send({ error: "Tapılmadı" });

    const c = await prisma.complaint.create({
      data: { orderId, customerId: userId, message },
    });
    await auditLog({ actorId: userId, action: "COMPLAINT_OPEN", entityType: "Complaint", entityId: c.id });
    return c;
  });

  app.post("/orders/:orderId/transfer-proof", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const { imageUrl } = z.object({ imageUrl: z.string().url() }).parse(req.body);

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: userId, paymentMethod: "TRANSFER" },
    });
    if (!order) return reply.code(404).send({ error: "Tapılmadı" });

    return prisma.transferProof.upsert({
      where: { orderId },
      create: { orderId, imageUrl },
      update: { imageUrl, status: "PENDING" },
    });
  });

  app.post("/orders/:orderId/refund-request", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const body = z.object({ reason: z.string().min(10) }).parse(req.body);

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: userId, status: { in: ["DELIVERED", "CANCELLED"] } },
    });
    if (!order) return reply.code(400).send({ error: "Geri ödəniş bu sifariş üçün mümkün deyil" });

    return prisma.refundRequest.upsert({
      where: { orderId },
      create: { orderId, amountAzn: order.totalAzn, reason: body.reason },
      update: { reason: body.reason, status: "PENDING" },
    });
  });

  app.post("/orders/:orderId/reorder", customer, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const prev = await prisma.order.findFirst({
      where: { id: orderId, customerId: userId },
      include: { items: true },
    });
    if (!prev) return reply.code(404).send({ error: "Tapılmadı" });

    return {
      restaurantId: prev.restaurantId,
      deliveryLine: prev.deliveryLine,
      items: prev.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
    };
  });
};