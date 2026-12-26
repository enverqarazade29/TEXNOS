import { LedgerAccount, LedgerKind, OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { auditLog } from "./audit.js";

/** Çatdırılanda komissiya və kuryer qazancı hesablanır */
export async function settleDeliveredOrder(orderId: string, actorId?: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: true },
  });
  if (!order || order.status !== OrderStatus.DELIVERED) return;

  const commission = Number(order.subtotalAzn) * order.restaurant.commission;
  const courierEarn = Number(order.deliveryFeeAzn);

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: { commissionAzn: commission, courierEarnAzn: courierEarn },
    });

    await tx.restaurantBalance.upsert({
      where: { restaurantId: order.restaurantId },
      create: { restaurantId: order.restaurantId, balanceAzn: -commission },
      update: { balanceAzn: { decrement: commission } },
    });

    await tx.ledgerEntry.create({
      data: {
        account: LedgerAccount.RESTAURANT,
        kind: LedgerKind.ORDER_COMMISSION,
        amountAzn: -commission,
        restaurantId: order.restaurantId,
        orderId,
        note: `Komissiya ${(order.restaurant.commission * 100).toFixed(0)}%`,
        createdById: actorId,
      },
    });

    if (order.courierId) {
      await tx.courierBalance.upsert({
        where: { courierId: order.courierId },
        create: { courierId: order.courierId, balanceAzn: courierEarn },
        update: { balanceAzn: { increment: courierEarn } },
      });
      await tx.ledgerEntry.create({
        data: {
          account: LedgerAccount.COURIER,
          kind: LedgerKind.COURIER_EARNING,
          amountAzn: courierEarn,
          courierId: order.courierId,
          orderId,
          createdById: actorId,
        },
      });
    }

    await tx.ledgerEntry.create({
      data: {
        account: LedgerAccount.PLATFORM,
        kind: LedgerKind.ORDER_COMMISSION,
        amountAzn: commission,
        orderId,
        restaurantId: order.restaurantId,
        note: "Platform komissiyası",
      },
    });
  });

  await auditLog({
    actorId,
    action: "SETTLE_ORDER",
    entityType: "Order",
    entityId: orderId,
    meta: { commission, courierEarn },
  });
}

/** Restoran qəbuldən sonra ləğv — cərimə */
export async function penaltyRestaurantCancel(orderId: string, actorId?: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  const penalty = 2;
  await prisma.$transaction(async (tx) => {
    await tx.restaurantBalance.upsert({
      where: { restaurantId: order.restaurantId },
      create: { restaurantId: order.restaurantId, balanceAzn: -penalty },
      update: { balanceAzn: { decrement: penalty } },
    });
    await tx.ledgerEntry.create({
      data: {
        account: LedgerAccount.RESTAURANT,
        kind: LedgerKind.CANCEL_PENALTY,
        amountAzn: -penalty,
        restaurantId: order.restaurantId,
        orderId,
        createdById: actorId,
      },
    });
  });
}

export async function processRefund(orderId: string, approvedById: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("NOT_FOUND");

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: { paymentStatus: "REFUNDED", status: OrderStatus.CANCELLED },
    });
    await tx.refundRequest.update({
      where: { orderId },
      data: { status: "APPROVED", approvedById, resolvedAt: new Date() },
    });
    await tx.ledgerEntry.create({
      data: {
        account: LedgerAccount.PLATFORM,
        kind: LedgerKind.REFUND,
        amountAzn: -Number(order.totalAzn),
        orderId,
        note: "Müştəri geri ödənişi",
        createdById: approvedById,
      },
    });
  });

  await auditLog({
    actorId: approvedById,
    action: "REFUND_APPROVED",
    entityType: "Order",
    entityId: orderId,
  });
}