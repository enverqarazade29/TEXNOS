import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const partnerNext: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.PENDING]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
};

const courierNext: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.READY]: [OrderStatus.PICKED_UP],
  [OrderStatus.PICKED_UP]: [OrderStatus.DELIVERED],
};

export function canPartnerSet(from: OrderStatus, to: OrderStatus): boolean {
  return partnerNext[from]?.includes(to) ?? false;
}

export function canCourierSet(from: OrderStatus, to: OrderStatus): boolean {
  return courierNext[from]?.includes(to) ?? false;
}

export async function transitionOrder(opts: {
  orderId: string;
  to: OrderStatus;
  message?: string;
  prepMinutes?: number;
  cancelReason?: string;
}) {
  const order = await prisma.order.findUnique({ where: { id: opts.orderId } });
  if (!order) throw new Error("NOT_FOUND");

  const data: {
    status: OrderStatus;
    prepMinutes?: number;
    estimatedReadyAt?: Date;
    cancelReason?: string | null;
  } = { status: opts.to };

  if (opts.prepMinutes != null) {
    data.prepMinutes = opts.prepMinutes;
    data.estimatedReadyAt = new Date(Date.now() + opts.prepMinutes * 60_000);
  }
  if (opts.to === OrderStatus.CANCELLED) {
    data.cancelReason = opts.cancelReason ?? null;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({ where: { id: opts.orderId }, data });
    await tx.orderEvent.create({
      data: {
        orderId: opts.orderId,
        status: opts.to,
        message: opts.message ?? opts.cancelReason,
      },
    });
    return o;
  });

  return updated;
}

/** Müştəri UI üçün addım-addım izləmə */
export const TRACK_STEPS: { key: OrderStatus; labelAz: string }[] = [
  { key: OrderStatus.PENDING, labelAz: "Gözləyir" },
  { key: OrderStatus.ACCEPTED, labelAz: "Qəbul edildi" },
  { key: OrderStatus.PREPARING, labelAz: "Hazırlanır" },
  { key: OrderStatus.READY, labelAz: "Kuryer gözlənilir" },
  { key: OrderStatus.PICKED_UP, labelAz: "Yoldadır" },
  { key: OrderStatus.DELIVERED, labelAz: "Çatdırıldı" },
];

export function stepIndex(status: OrderStatus): number {
  if (status === OrderStatus.CANCELLED) return -1;
  const i = TRACK_STEPS.findIndex((s) => s.key === status);
  return i >= 0 ? i : 0;
}