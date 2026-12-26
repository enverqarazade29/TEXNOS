import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireRoles } from "../plugins/requireAuth.js";
import { canCourierSet, transitionOrder } from "../services/orderFlow.js";
import { notifyUser } from "../services/notify.js";
import {
  acceptCourierOffer,
  assignCourierOffer,
  processExpiredOffers,
} from "../services/courierOffer.js";
import { distanceKm } from "../lib/geo.js";
import { settleDeliveredOrder } from "../services/settlement.js";

async function getCourier(userId: string) {
  return prisma.courier.findUnique({ where: { userId } });
}

export const courierRoutes: FastifyPluginAsync = async (app) => {
  const guard = { preHandler: requireRoles("COURIER", "ADMIN") };

  app.patch("/me", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const body = z.object({ isOnline: z.boolean() }).parse(req.body);
    let courier = await getCourier(userId);
    if (!courier) {
      courier = await prisma.courier.create({
        data: { userId, isOnline: body.isOnline, isActive: true },
      });
    } else {
      courier = await prisma.courier.update({
        where: { id: courier.id },
        data: { isOnline: body.isOnline },
      });
    }
    return courier;
  });

  app.patch("/location", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const { lat, lng } = z
      .object({ lat: z.number(), lng: z.number() })
      .parse(req.body);
    const courier = await getCourier(userId);
    if (!courier) throw new Error("no courier");

    await prisma.courier.update({
      where: { id: courier.id },
      data: { lastLat: lat, lastLng: lng, locationUpdatedAt: new Date() },
    });

    const active = await prisma.order.findFirst({
      where: { courierId: courier.id, status: OrderStatus.PICKED_UP },
    });
    if (active) {
      await prisma.order.update({
        where: { id: active.id },
        data: { courierLat: lat, courierLng: lng, courierLocationAt: new Date() },
      });
    }
    return { ok: true };
  });

  app.get("/offer/current", guard, async (req) => {
    await processExpiredOffers();
    const { userId } = req as AuthedRequest;
    const courier = await getCourier(userId);
    if (!courier) return null;

    const order = await prisma.order.findFirst({
      where: {
        offeredCourierId: courier.id,
        offerExpiresAt: { gt: new Date() },
        status: OrderStatus.READY,
        courierId: null,
      },
      include: {
        restaurant: { select: { name: true, address: true, lat: true, lng: true } },
        customer: { select: { fullName: true, phone: true } },
      },
    });
    if (!order) return null;

    const secsLeft = Math.max(
      0,
      Math.floor((order.offerExpiresAt!.getTime() - Date.now()) / 1000),
    );
    const from =
      courier.lastLat != null && courier.lastLng != null
        ? { lat: courier.lastLat, lng: courier.lastLng }
        : { lat: order.restaurant.lat ?? 39.87, lng: order.restaurant.lng ?? 48.06 };
    const km = distanceKm(from, {
      lat: order.restaurant.lat ?? 39.87,
      lng: order.restaurant.lng ?? 48.06,
    });

    return { order, secondsLeft: secsLeft, distanceKm: Math.round(km * 10) / 10 };
  });

  app.post("/offer/:orderId/accept", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    try {
      await acceptCourierOffer(orderId, userId);
      await transitionOrder({
        orderId,
        to: OrderStatus.PICKED_UP,
        message: "Kuryer təklifi qəbul etdi",
      });
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (order) {
        await notifyUser(order.customerId, "Sifariş yoldadır", "Kuryer yola çıxdı");
      }
      return { ok: true };
    } catch {
      return reply.code(400).send({ error: "Təklif etibarlı deyil və ya vaxt bitib" });
    }
  });

  app.post("/offer/:orderId/reject", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const courier = await getCourier(userId);
    if (!courier) return reply.code(404).send({ error: "Kuryer yoxdur" });

    const order = await prisma.order.findFirst({
      where: { id: orderId, offeredCourierId: courier.id },
    });
    if (!order) return reply.code(404).send({ error: "Təklif tapılmadı" });

    await prisma.order.update({
      where: { id: orderId },
      data: { offeredCourierId: null, offerExpiresAt: null },
    });
    await assignCourierOffer(orderId);
    return { ok: true };
  });

  app.get("/orders/mine", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const courier = await getCourier(userId);
    if (!courier) return [];

    return prisma.order.findMany({
      where: {
        courierId: courier.id,
        status: { in: [OrderStatus.READY, OrderStatus.PICKED_UP] },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        restaurant: { select: { name: true, address: true, lat: true, lng: true } },
        customer: { select: { fullName: true, phone: true } },
      },
    });
  });

  app.patch("/orders/:orderId", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const { orderId } = req.params as { orderId: string };
    const { status } = z
      .object({ status: z.enum([OrderStatus.PICKED_UP, OrderStatus.DELIVERED]) })
      .parse(req.body);

    const courier = await getCourier(userId);
    if (!courier) return reply.code(404).send({ error: "Kuryer profili yoxdur" });

    const order = await prisma.order.findFirst({
      where: { id: orderId, courierId: courier.id },
    });
    if (!order) return reply.code(404).send({ error: "Sifariş tapılmadı" });

    if (!canCourierSet(order.status, status)) {
      return reply.code(400).send({ error: "Status keçidi icazəli deyil" });
    }
    const updated = await transitionOrder({
      orderId,
      to: status,
      message: status === OrderStatus.DELIVERED ? "Çatdırıldı" : undefined,
    });
    if (status === OrderStatus.DELIVERED) {
      await settleDeliveredOrder(orderId, userId);
      await notifyUser(order.customerId, "Çatdırıldı", "Afiyet olsun!");
    }
    return updated;
  });

  app.get("/earnings", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const courier = await getCourier(userId);
    if (!courier) return { balanceAzn: 0, ledger: [] };

    const balance = await prisma.courierBalance.findUnique({ where: { courierId: courier.id } });
    const ledger = await prisma.ledgerEntry.findMany({
      where: { courierId: courier.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { balanceAzn: balance?.balanceAzn ?? 0, ledger };
  });

  app.put("/shifts", guard, async (req, reply) => {
    const { userId } = req as AuthedRequest;
    const courier = await getCourier(userId);
    if (!courier) return reply.code(404).send({ error: "Kuryer yoxdur" });

    const shifts = z
      .array(
        z.object({
          weekday: z.number().int().min(0).max(6),
          startMinute: z.number().int(),
          endMinute: z.number().int(),
        }),
      )
      .parse(req.body);

    for (const s of shifts) {
      await prisma.courierShift.upsert({
        where: { courierId_weekday: { courierId: courier!.id, weekday: s.weekday } },
        create: { courierId: courier!.id, ...s },
        update: { startMinute: s.startMinute, endMinute: s.endMinute },
      });
    }
    return { ok: true };
  });

  app.get("/shifts", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const courier = await getCourier(userId);
    if (!courier) return [];
    return prisma.courierShift.findMany({ where: { courierId: courier.id } });
  });

  app.get("/health", guard, async (req) => {
    const { userId } = req as AuthedRequest;
    const courier = await getCourier(userId);
    if (!courier) return { gpsOk: false };
    const stale =
      !courier.locationUpdatedAt ||
      Date.now() - courier.locationUpdatedAt.getTime() > 2 * 60 * 1000;
    return { gpsOk: !stale, lastLocationAt: courier.locationUpdatedAt };
  });
};