import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { distanceKm, IMISHLI_CENTER } from "../lib/geo.js";
import { notifyUser } from "./notify.js";

const OFFER_SECONDS = 60;

export async function processExpiredOffers() {
  const now = new Date();
  const expired = await prisma.order.findMany({
    where: {
      status: OrderStatus.READY,
      courierId: null,
      offeredCourierId: { not: null },
      offerExpiresAt: { lt: now },
    },
  });
  for (const o of expired) {
    await prisma.order.update({
      where: { id: o.id },
      data: { offeredCourierId: null, offerExpiresAt: null },
    });
    await assignCourierOffer(o.id);
  }
}

export async function assignCourierOffer(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: { select: { lat: true, lng: true, name: true } } },
  });
  if (!order || order.status !== OrderStatus.READY || order.courierId) return;

  await processExpiredOffers();

  const pickup = {
    lat: order.restaurant.lat ?? IMISHLI_CENTER.lat,
    lng: order.restaurant.lng ?? IMISHLI_CENTER.lng,
  };

  const couriers = await prisma.courier.findMany({
    where: { isOnline: true, isActive: true },
    include: { user: true },
  });

  const candidates = couriers
    .map((c) => {
      const pos =
        c.lastLat != null && c.lastLng != null
          ? { lat: c.lastLat, lng: c.lastLng }
          : IMISHLI_CENTER;
      return { courier: c, km: distanceKm(pos, pickup) };
    })
    .sort((a, b) => a.km - b.km);

  const alreadyOffered = order.offeredCourierId;
  const next = candidates.find((x) => x.courier.id !== alreadyOffered) ?? candidates[0];
  if (!next) return;

  const expiresAt = new Date(Date.now() + OFFER_SECONDS * 1000);
  await prisma.order.update({
    where: { id: orderId },
    data: { offeredCourierId: next.courier.id, offerExpiresAt: expiresAt },
  });

  await notifyUser(
    next.courier.userId,
    "Yeni çatdırılma təklifi",
    `${order.restaurant.name} — ~${next.km.toFixed(1)} km · 60 saniyə`,
    { orderId, type: "courier_offer" },
  );
}

export async function acceptCourierOffer(orderId: string, courierUserId: string) {
  const courier = await prisma.courier.findUnique({ where: { userId: courierUserId } });
  if (!courier?.isOnline) throw new Error("OFFLINE");

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      status: OrderStatus.READY,
      offeredCourierId: courier.id,
      offerExpiresAt: { gt: new Date() },
      courierId: null,
    },
  });
  if (!order) throw new Error("NO_OFFER");

  await prisma.order.update({
    where: { id: orderId },
    data: {
      courierId: courier.id,
      offeredCourierId: null,
      offerExpiresAt: null,
    },
  });

  return order;
}