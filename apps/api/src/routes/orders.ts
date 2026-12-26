import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { getBearerToken, verifyToken } from "../lib/auth.js";
import { OrderStatus, PaymentMethod } from "@prisma/client";
import { notifyUser } from "../services/notify.js";
import { orderTrackingDto } from "../lib/orderDto.js";
import { validatePromo, discountAmount } from "../services/promo.js";
import { estimateDeliveryAt, autoPrepMinutes } from "../services/eta.js";
import { geocodeDeliveryLine } from "../services/geocode.js";

const createOrderBody = z.object({
  restaurantId: z.string(),
  deliveryLine: z.string().min(5),
  deliveryLat: z.number().optional(),
  deliveryLng: z.number().optional(),
  paymentMethod: z.enum(["CASH", "TRANSFER", "CARD"]),
  note: z.string().optional(),
  items: z.array(z.object({ menuItemId: z.string(), quantity: z.number().int().min(1) })).min(1),
  promoCode: z.string().optional(),
});

export const orderRoutes: FastifyPluginAsync = async (app) => {
  app.post("/", async (req, reply) => {
    const token = getBearerToken(req);
    if (!token) return reply.code(401).send({ error: "Giriş tələb olunur" });
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      return reply.code(401).send({ error: "Token etibarsızdır" });
    }

    const body = createOrderBody.parse(req.body);

    let deliveryLat = body.deliveryLat;
    let deliveryLng = body.deliveryLng;
    if (deliveryLat == null || deliveryLng == null) {
      const geo = await geocodeDeliveryLine(body.deliveryLine);
      if (geo) {
        deliveryLat = geo.lat;
        deliveryLng = geo.lng;
      }
    }

    const restCheck = await prisma.restaurant.findUnique({
      where: { id: body.restaurantId },
      select: { isActive: true, isTemporarilyClosed: true, name: true },
    });
    if (!restCheck?.isActive || restCheck.isTemporarilyClosed) {
      return reply.code(400).send({ error: "Restoran hazırda sifariş qəbul etmir" });
    }

    const menuItems = await prisma.menuItem.findMany({
      where: {
        id: { in: body.items.map((i) => i.menuItemId) },
        isAvailable: true,
        category: { restaurantId: body.restaurantId },
      },
    });
    if (menuItems.length !== body.items.length) {
      return reply.code(400).send({ error: "Menyu məhsulu tapılmadı və ya restorana aid deyil" });
    }

    const priceById = new Map(menuItems.map((m) => [m.id, m.priceAzn]));
    let subtotal = 0;
    for (const line of body.items) {
      subtotal += Number(priceById.get(line.menuItemId)) * line.quantity;
    }
    const deliveryFee = 2;
    let discount = 0;
    let promoId: string | undefined;
    if (body.promoCode) {
      try {
        const promo = await validatePromo(body.promoCode);
        discount = discountAmount(promo, subtotal);
        promoId = promo.id;
      } catch {
        return reply.code(400).send({ error: "Promokod etibarlı deyil" });
      }
    }
    const total = Math.max(0, subtotal - discount) + deliveryFee;
    const prepGuess = autoPrepMinutes(body.items.reduce((s, i) => s + i.quantity, 0));
    const estimatedDeliveryAt = estimateDeliveryAt(prepGuess);

    const paymentStatus =
      body.paymentMethod === PaymentMethod.TRANSFER ? "AWAITING_TRANSFER_PROOF" : "PENDING";

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: body.restaurantId },
      select: { ownerId: true, name: true },
    });

    const order = await prisma.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          customerId: payload.sub,
          restaurantId: body.restaurantId,
          paymentMethod: body.paymentMethod,
          paymentStatus,
          deliveryLine: body.deliveryLine,
          deliveryLat,
          deliveryLng,
          subtotalAzn: subtotal,
          deliveryFeeAzn: deliveryFee,
          discountAzn: discount,
          promoCodeId: promoId,
          totalAzn: total,
          estimatedDeliveryAt,
          note: body.note,
          items: {
            create: body.items.map((line) => ({
              menuItemId: line.menuItemId,
              quantity: line.quantity,
              unitPrice: priceById.get(line.menuItemId)!,
            })),
          },
        },
        include: { items: true },
      });
      await tx.orderEvent.create({
        data: { orderId: o.id, status: OrderStatus.PENDING, message: "Sifariş yaradıldı" },
      });
      if (promoId) {
        await tx.promoCode.update({ where: { id: promoId }, data: { usedCount: { increment: 1 } } });
      }
      return o;
    });

    if (restaurant) {
      await notifyUser(restaurant.ownerId, "Yeni sifariş", `${total.toFixed(2)} ₼ — ${body.deliveryLine}`);
    }

    return order;
  });

  app.get("/mine", async (req, reply) => {
    const token = getBearerToken(req);
    if (!token) return reply.code(401).send({ error: "Giriş tələb olunur" });
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      return reply.code(401).send({ error: "Token etibarsızdır" });
    }

    const list = await prisma.order.findMany({
      where: { customerId: payload.sub },
      orderBy: { createdAt: "desc" },
      include: {
        restaurant: { select: { name: true, lat: true, lng: true } },
        events: { orderBy: { createdAt: "asc" } },
        review: true,
        items: { include: { menuItem: { select: { name: true } } } },
      },
    });

    return list.map((o) => orderTrackingDto(o));
  });

  app.get("/:orderId", async (req, reply) => {
    const token = getBearerToken(req);
    if (!token) return reply.code(401).send({ error: "Giriş tələb olunur" });
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      return reply.code(401).send({ error: "Token etibarsızdır" });
    }

    const { orderId } = req.params as { orderId: string };
    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: payload.sub },
      include: {
        restaurant: { select: { name: true, lat: true, lng: true } },
        events: { orderBy: { createdAt: "asc" } },
        review: true,
        items: { include: { menuItem: { select: { name: true, imageUrl: true } } } },
      },
    });
    if (!order) return reply.code(404).send({ error: "Tapılmadı" });
    return orderTrackingDto(order);
  });
};