import { createHash, randomInt } from "node:crypto";
import type { OtpPurpose } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const OTP_TTL_SEC = 5 * 60;
const RESEND_COOLDOWN_SEC = 60;
const MAX_ATTEMPTS = 5;

export function normalizePhone(phone: string) {
  return phone.replace(/\s/g, "").trim();
}

function hashOtp(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

/** Hazırda SMS yox — konsola yazır. Sonra Twilio və s. buraya qoşulacaq. */
export async function deliverOtpSms(phone: string, code: string) {
  console.log(`[TEXFOOD OTP] ${phone} → təsdiq kodu: ${code} (${OTP_TTL_SEC}s)`);
}

function devReturnsCode() {
  return process.env.OTP_DEV_RETURN_CODE === "1" || process.env.NODE_ENV !== "production";
}

export async function sendPhoneOtp(phone: string, purpose: OtpPurpose) {
  const normalized = normalizePhone(phone);
  if (normalized.length < 9) throw new Error("Telefon düzgün deyil");

  const recent = await prisma.phoneOtp.findFirst({
    where: { phone: normalized, purpose },
    orderBy: { createdAt: "desc" },
  });
  if (recent) {
    const sec = (Date.now() - recent.createdAt.getTime()) / 1000;
    if (sec < RESEND_COOLDOWN_SEC) {
      const wait = Math.ceil(RESEND_COOLDOWN_SEC - sec);
      throw new Error(`Yeni kod üçün ${wait} saniyə gözləyin`);
    }
  }

  const code = String(randomInt(100_000, 1_000_000));
  const expiresAt = new Date(Date.now() + OTP_TTL_SEC * 1000);

  await prisma.phoneOtp.deleteMany({ where: { phone: normalized, purpose } });
  await prisma.phoneOtp.create({
    data: { phone: normalized, codeHash: hashOtp(code), purpose, expiresAt },
  });

  await deliverOtpSms(normalized, code);

  const body: { ok: true; expiresInSec: number; devCode?: string } = {
    ok: true,
    expiresInSec: OTP_TTL_SEC,
  };
  if (devReturnsCode()) body.devCode = code;
  return body;
}

export async function verifyPhoneOtp(phone: string, purpose: OtpPurpose, code: string) {
  const normalized = normalizePhone(phone);
  const otp = await prisma.phoneOtp.findFirst({
    where: { phone: normalized, purpose },
    orderBy: { createdAt: "desc" },
  });
  if (!otp) return { ok: false as const, error: "Kod tapılmadı — yenidən göndərin" };

  if (otp.expiresAt < new Date()) {
    await prisma.phoneOtp.delete({ where: { id: otp.id } });
    return { ok: false as const, error: "Kodun müddəti bitib" };
  }

  if (otp.attempts >= MAX_ATTEMPTS) {
    await prisma.phoneOtp.delete({ where: { id: otp.id } });
    return { ok: false as const, error: "Çox yanlış cəhd — yenidən kod göndərin" };
  }

  const match = hashOtp(code.trim()) === otp.codeHash;
  if (!match) {
    await prisma.phoneOtp.update({
      where: { id: otp.id },
      data: { attempts: otp.attempts + 1 },
    });
    return { ok: false as const, error: "Kod səhvdir" };
  }

  await prisma.phoneOtp.delete({ where: { id: otp.id } });
  return { ok: true as const };
}