import type { Order, OrderEvent, Review } from "@prisma/client";
import { OrderStatus } from "@prisma/client";
import { stepIndex, TRACK_STEPS } from "../services/orderFlow.js";

export function orderTrackingDto(
  order: Order & {
    events?: OrderEvent[];
    review?: Review | null;
    restaurant?: { name: string; lat: number | null; lng: number | null };
  },
) {
  const idx = stepIndex(order.status);
  const trackable =
    order.status === OrderStatus.PICKED_UP &&
    order.courierLat != null &&
    order.courierLng != null;

  return {
    id: order.id,
    status: order.status,
    prepMinutes: order.prepMinutes,
    estimatedReadyAt: order.estimatedReadyAt,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    cancelReason: order.cancelReason,
    deliveryLine: order.deliveryLine,
    deliveryLat: order.deliveryLat,
    deliveryLng: order.deliveryLng,
    totalAzn: order.totalAzn,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    createdAt: order.createdAt,
    restaurantName: order.restaurant?.name,
    restaurantLat: order.restaurant?.lat,
    restaurantLng: order.restaurant?.lng,
    courier:
      trackable || order.courierLat != null
        ? {
            lat: order.courierLat,
            lng: order.courierLng,
            updatedAt: order.courierLocationAt,
          }
        : null,
    canReview: order.status === OrderStatus.DELIVERED && !order.review,
    review: order.review
      ? { rating: order.review.rating, comment: order.review.comment }
      : null,
    steps: TRACK_STEPS.map((s, i) => ({
      key: s.key,
      label: s.labelAz,
      done: order.status === "CANCELLED" ? false : i <= idx,
      current: order.status !== "CANCELLED" && s.key === order.status,
    })),
    timeline: order.events?.map((e) => ({
      status: e.status,
      message: e.message,
      at: e.createdAt,
    })),
  };
}