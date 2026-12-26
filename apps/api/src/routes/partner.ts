import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireRoles } from "../plugins/requireAuth.js";
import { canPartnerSet, transitionOrder } from "../services/orderFlow.js";
import { notifyUser } from "../services/notify.js";
import { assignCourierOffer } from "../services/courierOffer.js";
import { penaltyRestaurantCancel } from "../services/settlement.js";
import { autoPrepMinutes } from "../services/eta.js";
import { auditLog } from "../services/audit.js";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { r2Enabled, uploadPublicObject } from "../services/r2.js";
import { orderTrackingDto } from "../lib/orderDto.js";

async function getOwnerRestaurant(userId: string) {
  return prisma.restaurant.findUnique({ where: { ownerId: userId } });
}

export const partnerRoutes: FastifyPluginAsync = async (app) => {
  const guard = { preHandler: requireRoles("RESTAURANT", "ADMIN") };

  app.get("/stats", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return { todayOrders: 0, todayRevenue: 0 };
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const agg = await prisma.order.aggregate({
      where: { restaurantId: restaurant.id, createdAt: { gte: start }, status: "DELIVERED" },
      _count: true,
      _sum: { subtotalAzn: true },
    });
    return { todayOrders: agg._count, todayRevenue: agg._sum.subtotalAzn };
  });

  app.patch("/restaurant", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const body = z
      .object({
        isTemporarilyClosed: z.boolean().optional(),
        hours: z
          .array(
            z.object({
              weekday: z.number().int().min(0).max(6),
              openMinute: z.number().int().min(0).max(24 * 60),
              closeMinute: z.number().int().min(0).max(24 * 60),
            }),
          )
          .optional(),
      })
      .parse(req.body);
    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return reply.code(404).send({ error: "Restoran yoxdur" });

    if (body.isTemporarilyClosed != null) {
      await prisma.restaurant.update({
        where: { id: restaurant.id },
        data: { isTemporarilyClosed: body.isTemporarilyClosed },
      });
    }
    if (body.hours) {
      for (const h of body.hours) {
        await prisma.restaurantHours.upsert({
          where: { restaurantId_weekday: { restaurantId: restaurant.id, weekday: h.weekday } },
          create: { restaurantId: restaurant.id, ...h },
          update: { openMinute: h.openMinute, closeMinute: h.closeMinute },
        });
      }
    }
    return prisma.restaurant.findUnique({
      where: { id: restaurant.id },
      include: { hours: true, balance: true },
    });
  });

  app.get("/restaurant", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return reply.code(404).send({ error: "Restoran profili yoxdur" });
    return prisma.restaurant.findUnique({
      where: { id: restaurant.id },
      include: { hours: true, balance: true },
    });
  });

  app.get("/menu", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return reply.code(404).send({ error: "Restoran profili yoxdur" });
    return prisma.restaurant.findUnique({
      where: { id: restaurant.id },
      include: {
        categories: {
          orderBy: { sortOrder: "asc" },
          include: { items: { orderBy: { name: "asc" } } },
        },
      },
    });
  });

  app.patch("/menu/items/:itemId", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { itemId } = req.params as { itemId: string };
    const body = z
      .object({
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        priceAzn: z.number().positive().optional(),
        imageUrl: z.union([z.string().url(), z.null()]).optional(),
        isAvailable: z.boolean().optional(),
      })
      .parse(req.body);

    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return reply.code(404).send({ error: "Restoran profili yoxdur" });

    const item = await prisma.menuItem.findFirst({
      where: { id: itemId, category: { restaurantId: restaurant.id } },
    });
    if (!item) return reply.code(404).send({ error: "Məhsul tapılmadı" });

    return prisma.menuItem.update({
      where: { id: itemId },
      data: {
        name: body.name,
        description: body.description,
        priceAzn: body.priceAzn,
        imageUrl: body.imageUrl === undefined ? undefined : body.imageUrl,
        isAvailable: body.isAvailable,
      },
    });
  });

  app.get("/orders", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return [];

    const statusQ = (req.query as { status?: string }).status;
    const statusFilter = statusQ ? { status: statusQ as OrderStatus } : {};

    return prisma.order.findMany({
      where: { restaurantId: restaurant.id, ...statusFilter },
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { fullName: true, phone: true } },
        items: { include: { menuItem: { select: { name: true, imageUrl: true } } } },
        courier: { include: { user: { select: { fullName: true, phone: true } } } },
      },
    });
  });

  const patchBody = z.discriminatedUnion("action", [
    z.object({
      action: z.literal("accept"),
      prepMinutes: z.number().int().min(5).max(120).optional(),
    }),
    z.object({
      action: z.literal("reject"),
      reason: z.string().min(3).max(200),
    }),
    z.object({
      action: z.literal("status"),
      status: z.enum([
        OrderStatus.PREPARING,
        OrderStatus.READY,
        OrderStatus.ACCEPTED,
      ]),
    }),
  ]);

  app.patch("/orders/:orderId", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const body = patchBody.parse(req.body);

    const restaurant = await getOwnerRestaurant(userId);
    if (!restaurant) return reply.code(404).send({ error: "Restoran profili yoxdur" });

    const order = await prisma.order.findFirst({
      where: { id: orderId, restaurantId: restaurant.id },
    });
    if (!order) return reply.code(404).send({ error: "Sifariş tapılmadı" });

    try {
      if (body.action === "accept") {
        if (!canPartnerSet(order.status, OrderStatus.ACCEPTED)) {
          return reply.code(400).send({ error: "Bu sifariş artıq qəbul edilə bilməz" });
        }
        const itemCount = await prisma.orderItem.aggregate({
          where: { orderId },
          _sum: { quantity: true },
        });
        const suggested = autoPrepMinutes(itemCount._sum.quantity ?? 1);
        const prep = body.prepMinutes ?? suggested;
        const updated = await transitionOrder({
          orderId,
          to: OrderStatus.ACCEPTED,
          prepMinutes: prep,
          message: `Təxmini hazırlıq: ${prep} dəq (tövsiyə: ${suggested})`,
        });
        await notifyUser(
          order.customerId,
          "Sifariş qəbul edildi",
          `${restaurant.name} — ~${prep} dəqiqə`,
        );
        return orderTrackingDto({
          ...updated,
          restaurant: { name: restaurant.name, lat: restaurant.lat, lng: restaurant.lng },
        });
      }

      if (body.action === "reject") {
        if (!canPartnerSet(order.status, OrderStatus.CANCELLED)) {
          return reply.code(400).send({ error: "Rədd mümkün deyil" });
        }
        const penalize =
          order.status === OrderStatus.ACCEPTED || order.status === OrderStatus.PREPARING;
        const updated = await transitionOrder({
          orderId,
          to: OrderStatus.CANCELLED,
          cancelReason: body.reason,
        });
        if (penalize) await penaltyRestaurantCancel(orderId, userId);
        await auditLog({
          actorId: userId,
          action: penalize ? "RESTAURANT_CANCEL_PENALTY" : "RESTAURANT_REJECT",
          entityType: "Order",
          entityId: orderId,
        });
        await notifyUser(order.customerId, "Sifariş rədd edildi", body.reason);
        return orderTrackingDto({
          ...updated,
          restaurant: { name: restaurant.name, lat: restaurant.lat, lng: restaurant.lng },
        });
      }

      if (!canPartnerSet(order.status, body.status)) {
        return reply.code(400).send({ error: "Status keçidi icazəli deyil" });
      }
      const updated = await transitionOrder({ orderId, to: body.status });
      if (body.status === OrderStatus.READY) {
        await notifyUser(order.customerId, "Sifariş hazırdır", "Kuryer yola düşəcək");
        await assignCourierOffer(orderId);
      }
      return orderTrackingDto({
        ...updated,
        restaurant: { name: restaurant.name, lat: restaurant.lat, lng: restaurant.lng },
      });
    } catch {
      return reply.code(400).send({ error: "Əməliyyat alınmadı" });
    }
  });

  app.post("/upload", guard, async (req, reply) => {
    const file = await req.file();
    if (!file) return reply.code(400).send({ error: "Fayl yoxdur" });
    const ext = path.extname(file.filename) || ".jpg";
    const name = `${randomUUID()}${ext}`;
    const chunks: Buffer[] = [];
    for await (const chunk of file.file) chunks.push(Buffer.from(chunk));
    const buffer = Buffer.concat(chunks);
    const contentType = file.mimetype || "image/jpeg";

    if (r2Enabled()) {
      try {
        const url = await uploadPublicObject(`menu/${name}`, buffer, contentType);
        return { url };
      } catch (e) {
        const msg = e instanceof Error ? e.message : "R2 yükləmə alınmadı";
        return reply.code(502).send({ error: msg });
      }
    }

    const dir = path.join(process.cwd(), "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), buffer);
    const base = process.env.PUBLIC_API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
    return { url: `${base}/uploads/${name}` };
  });
};