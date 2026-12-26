import type { FastifyPluginAsync } from "fastify";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signToken } from "../lib/auth.js";
import { verifyAppleIdToken, verifyGoogleIdToken } from "../services/oauthVerify.js";
import { normalizePhone, sendPhoneOtp, verifyPhoneOtp } from "../services/otp.js";

const otpPurposeBody = z.object({
  phone: z.string().min(9).max(20),
  purpose: z.enum(["register", "login"]),
});

const otpLoginBody = z.object({
  phone: z.string().min(9).max(20),
  code: z.string().length(6),
});

const registerBody = z.object({
  phone: z.string().min(9).max(20),
  password: z.string().min(6),
  fullName: z.string().min(2),
  code: z.string().length(6),
  role: z.enum(["CUSTOMER", "RESTAURANT", "COURIER"]).optional(),
});

const loginBody = z.object({
  phone: z.string(),
  password: z.string(),
});

const socialBody = z.object({
  provider: z.enum(["google", "apple"]),
  idToken: z.string().min(20),
  fullName: z.string().min(1).optional(),
});

function oauthPhone(provider: string, sub: string) {
  const clean = sub.replace(/\W/g, "").slice(0, 24);
  return `oauth.${provider}.${clean}`;
}

async function findOrCreateSocialUser(
  provider: "google" | "apple",
  sub: string,
  email: string | undefined,
  fullName: string,
) {
  const existing = await prisma.user.findFirst({
    where: { oauthProvider: provider, oauthSubject: sub },
  });
  if (existing) return existing;

  if (email) {
    const byEmail = await prisma.user.findUnique({ where: { email } });
    if (byEmail) {
      if (byEmail.oauthProvider && byEmail.oauthSubject) return byEmail;
      return prisma.user.update({
        where: { id: byEmail.id },
        data: { oauthProvider: provider, oauthSubject: sub, fullName: byEmail.fullName || fullName },
      });
    }
  }

  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  let phone = oauthPhone(provider, sub);
  const clash = await prisma.user.findUnique({ where: { phone } });
  if (clash) phone = `${phone}.${randomBytes(3).toString("hex")}`;

  return prisma.user.create({
    data: {
      phone,
      passwordHash,
      fullName,
      email: email ?? null,
      oauthProvider: provider,
      oauthSubject: sub,
      role: "CUSTOMER",
    },
  });
}

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post("/otp/send", async (req, reply) => {
    const body = otpPurposeBody.parse(req.body);
    const phone = normalizePhone(body.phone);
    const purpose = body.purpose === "register" ? "REGISTER" : "LOGIN";

    if (purpose === "REGISTER") {
      const exists = await prisma.user.findUnique({ where: { phone } });
      if (exists) return reply.code(409).send({ error: "Bu telefon artıq qeydiyyatdadır" });
    } else {
      const user = await prisma.user.findUnique({ where: { phone } });
      if (!user) return reply.code(404).send({ error: "Bu nömrə ilə hesab tapılmadı" });
      if (user.phone.startsWith("oauth.")) {
        return reply.code(400).send({ error: "Google/Apple ilə daxil olun" });
      }
    }

    try {
      return await sendPhoneOtp(phone, purpose);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Kod göndərilmədi";
      return reply.code(429).send({ error: msg });
    }
  });

  app.post("/otp/login", async (req, reply) => {
    const body = otpLoginBody.parse(req.body);
    const phone = normalizePhone(body.phone);
    const check = await verifyPhoneOtp(phone, "LOGIN", body.code);
    if (!check.ok) return reply.code(401).send({ error: check.error });

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return reply.code(404).send({ error: "Hesab tapılmadı" });

    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role } };
  });

  app.post("/social", async (req, reply) => {
    const body = socialBody.parse(req.body);
    try {
      const profile =
        body.provider === "google"
          ? await verifyGoogleIdToken(body.idToken)
          : await verifyAppleIdToken(body.idToken);

      const fullName = body.fullName?.trim() || profile.fullName;
      const user = await findOrCreateSocialUser(body.provider, profile.sub, profile.email, fullName);
      const token = signToken({ sub: user.id, role: user.role });
      return {
        token,
        user: { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role, email: user.email },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sosial giriş alınmadı";
      return reply.code(401).send({ error: msg });
    }
  });
  app.post("/register", async (req, reply) => {
    const body = registerBody.parse(req.body);
    const phone = normalizePhone(body.phone);
    const exists = await prisma.user.findUnique({ where: { phone } });
    if (exists) return reply.code(409).send({ error: "Bu telefon artıq qeydiyyatdadır" });

    const check = await verifyPhoneOtp(phone, "REGISTER", body.code);
    if (!check.ok) return reply.code(401).send({ error: check.error });

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        phone,
        passwordHash,
        fullName: body.fullName,
        role: body.role ?? "CUSTOMER",
      },
    });

    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role } };
  });

  app.post("/login", async (req, reply) => {
    const body = loginBody.parse(req.body);
    const phone = normalizePhone(body.phone);
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return reply.code(401).send({ error: "Telefon və ya şifrə səhvdir" });

    const ok = await bcrypt.compare(body.password, user.passwordHash);
    if (!ok) return reply.code(401).send({ error: "Telefon və ya şifrə səhvdir" });

    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: { id: user.id, phone: user.phone, fullName: user.fullName, role: user.role } };
  });
};