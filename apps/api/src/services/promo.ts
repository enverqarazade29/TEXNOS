import type { PromoCode } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

export async function validatePromo(code: string): Promise<PromoCode> {
  const promo = await prisma.promoCode.findUnique({ where: { code: code.toUpperCase() } });
  if (!promo || !promo.isActive) throw new Error("INVALID");
  if (promo.expiresAt && promo.expiresAt < new Date()) throw new Error("EXPIRED");
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) throw new Error("LIMIT");
  return promo;
}

export function discountAmount(promo: PromoCode, subtotal: number): number {
  if (promo.type === "PERCENT") {
    return Math.min(subtotal, (subtotal * Number(promo.valueAzn)) / 100);
  }
  return Math.min(subtotal, Number(promo.valueAzn));
}