import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { authRoutes } from "./routes/auth.js";
import { restaurantRoutes } from "./routes/restaurants.js";
import { orderRoutes } from "./routes/orders.js";
import { partnerRoutes } from "./routes/partner.js";
import { courierRoutes } from "./routes/courier.js";
import { meRoutes } from "./routes/me.js";
import { paymentRoutes } from "./routes/payments.js";
import { reviewRoutes } from "./routes/reviews.js";
import { adminRoutes } from "./routes/admin.js";
import { customerRoutes } from "./routes/customer.js";
import { r2Enabled } from "./services/r2.js";

const port = Number(process.env.PORT) || 3000;

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });
await app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024 } });
const uploadDir = path.join(process.cwd(), "uploads");
await mkdir(uploadDir, { recursive: true });
await app.register(fastifyStatic, { root: uploadDir, prefix: "/uploads/" });

app.get("/", async () => ({
  service: "texfood-api",
  message: "TEXFOOD API işləyir. Mobil tətbiq EXPO_PUBLIC_API_URL ilə bu serverə qoşulur.",
  routes: {
    health: "GET /health",
    auth:
      "POST /auth/otp/send, POST /auth/otp/login, POST /auth/login, POST /auth/register (+ code), POST /auth/social",
    restaurants: "GET /restaurants, GET /restaurants/:id/menu",
    orders: "POST /orders, GET /orders/mine (Bearer token)",
    partner: "GET/PATCH /partner/* (RESTAURANT token)",
    courier: "GET/PATCH /courier/* (COURIER token)",
  },
}));

app.get("/health", async () => ({
  ok: true,
  service: "texfood-api",
  storage: r2Enabled() ? "cloudflare-r2" : "local-uploads",
}));

await app.register(authRoutes, { prefix: "/auth" });
await app.register(restaurantRoutes, { prefix: "/restaurants" });
await app.register(orderRoutes, { prefix: "/orders" });
await app.register(partnerRoutes, { prefix: "/partner" });
await app.register(courierRoutes, { prefix: "/courier" });
await app.register(meRoutes, { prefix: "/me" });
await app.register(paymentRoutes, { prefix: "/payments" });
await app.register(reviewRoutes, { prefix: "/reviews" });
await app.register(adminRoutes, { prefix: "/admin" });
await app.register(customerRoutes, { prefix: "/customer" });

try {
  await app.listen({ port, host: "0.0.0.0" });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}