import type { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma.js";
import { restaurantRating } from "./reviews.js";

export const restaurantRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async () => {
    const list = await prisma.restaurant.findMany({
      where: { isActive: true, isTemporarilyClosed: false },
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        imageUrl: true,
        lat: true,
        lng: true,
      },
      orderBy: { name: "asc" },
    });
    return Promise.all(
      list.map(async (r) => ({
        ...r,
        rating: await restaurantRating(r.id),
      })),
    );
  });

  app.get("/popular-items", async () => {
    return prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        imageUrl: { not: null },
        category: { restaurant: { isActive: true, isTemporarilyClosed: false } },
      },
      take: 30,
      orderBy: { name: "asc" },
      include: {
        category: {
          include: { restaurant: { select: { id: true, name: true, imageUrl: true } } },
        },
      },
    });
  });

  app.get("/search", async (req) => {
    const q = ((req.query as { q?: string }).q ?? "").trim();
    if (q.length < 2) return { restaurants: [], items: [] };

    const restaurants = await prisma.restaurant.findMany({
      where: {
        isActive: true,
        isTemporarilyClosed: false,
        OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }],
      },
      take: 15,
    });

    const items = await prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        name: { contains: q, mode: "insensitive" },
        category: { restaurant: { isActive: true, isTemporarilyClosed: false } },
      },
      take: 20,
      include: { category: { include: { restaurant: { select: { id: true, name: true } } } } },
    });

    return { restaurants, items };
  });

  app.get("/:id/menu", async (req, reply) => {
    const { id } = req.params as { id: string };
    const restaurant = await prisma.restaurant.findFirst({
      where: { id, isActive: true },
      include: {
        categories: {
          orderBy: { sortOrder: "asc" },
          include: {
            items: { where: { isAvailable: true }, orderBy: { name: "asc" } },
          },
        },
      },
    });
    if (!restaurant) return reply.code(404).send({ error: "Restoran tapılmadı" });
    return restaurant;
  });
};