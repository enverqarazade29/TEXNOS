/** Təxmini çatdırılma: hazırlıq + 15 dəq kuryer */
export function estimateDeliveryAt(prepMinutes: number | null | undefined): Date {
  const prep = prepMinutes ?? 30;
  const courierLeg = 15;
  return new Date(Date.now() + (prep + courierLeg) * 60_000);
}

export function autoPrepMinutes(itemCount: number): number {
  return Math.min(60, Math.max(15, 10 + itemCount * 3));
}