import { OAuth2Client } from "google-auth-library";
import { createRemoteJWKSet, jwtVerify } from "jose";

const appleJwks = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));

function googleAudiences(): string[] {
  const raw = process.env.GOOGLE_CLIENT_IDS ?? process.env.GOOGLE_CLIENT_ID ?? "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function verifyGoogleIdToken(idToken: string) {
  const audiences = googleAudiences();
  if (audiences.length === 0) throw new Error("GOOGLE_CLIENT_IDS konfiqurasiya olunmayıb");

  const client = new OAuth2Client();
  const ticket = await client.verifyIdToken({ idToken, audience: audiences });
  const payload = ticket.getPayload();
  if (!payload?.sub) throw new Error("Google token etibarsızdır");

  return {
    sub: payload.sub,
    email: payload.email ?? undefined,
    fullName: payload.name ?? payload.email?.split("@")[0] ?? "TEXFOOD istifadəçi",
  };
}

export async function verifyAppleIdToken(idToken: string) {
  const audience = process.env.APPLE_CLIENT_ID;
  if (!audience) throw new Error("APPLE_CLIENT_ID konfiqurasiya olunmayıb");

  const { payload } = await jwtVerify(idToken, appleJwks, {
    issuer: "https://appleid.apple.com",
    audience,
  });
  if (!payload.sub) throw new Error("Apple token etibarsızdır");

  return {
    sub: String(payload.sub),
    email: typeof payload.email === "string" ? payload.email : undefined,
    fullName: "Apple istifadəçi",
  };
}