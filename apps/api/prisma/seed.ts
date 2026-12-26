import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("demo1234", 10);

  const admin = await prisma.user.upsert({
    where: { phone: "+994501234567" },
    update: {},
    create: {
      phone: "+994501234567",
      passwordHash,
      fullName: "TEXFOOD Admin",
      role: "ADMIN",
    },
  });

  const owner = await prisma.user.upsert({
    where: { phone: "+994507654321" },
    update: {},
    create: {
      phone: "+994507654321",
      passwordHash,
      fullName: "İmişli Döner",
      role: "RESTAURANT",
    },
  });

  const restaurant = await prisma.restaurant.upsert({
    where: { ownerId: owner.id },
    update: {
      isActive: true,
      imageUrl: "https://images.unsplash.com/photo-1529006557810-274b0b3c6b5e?w=800",
    },
    create: {
      ownerId: owner.id,
      name: "İmişli Döner Evi",
      description: "Döner, lavaş, içki — İmişli mərkəz",
      address: "İmişli, Heydər Əliyev prospekti",
      imageUrl: "https://images.unsplash.com/photo-1529006557810-274b0b3c6b5e?w=800",
      lat: 39.8699,
      lng: 48.0599,
      isActive: true,
    },
  });

  const cat = await prisma.menuCategory.upsert({
    where: { id: "seed-cat-doner" },
    update: {},
    create: {
      id: "seed-cat-doner",
      restaurantId: restaurant.id,
      name: "Əsas yeməklər",
      sortOrder: 1,
    },
  });

  await prisma.menuItem.upsert({
    where: { id: "seed-item-doner" },
    update: {
      imageUrl: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600",
    },
    create: {
      id: "seed-item-doner",
      categoryId: cat.id,
      name: "Döner lavash",
      description: "Toyuq, sous, tərəvəz",
      priceAzn: 6.5,
      imageUrl: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600",
    },
  });

  await prisma.menuItem.upsert({
    where: { id: "seed-item-ayran" },
    update: {
      imageUrl: "https://images.unsplash.com/photo-1625740336955-9ee3b455bf07?w=600",
    },
    create: {
      id: "seed-item-ayran",
      categoryId: cat.id,
      name: "Ayran 0.5L",
      priceAzn: 1.5,
      imageUrl: "https://images.unsplash.com/photo-1625740336955-9ee3b455bf07?w=600",
    },
  });

  const courierUser = await prisma.user.upsert({
    where: { phone: "+994501111111" },
    update: {},
    create: {
      phone: "+994501111111",
      passwordHash,
      fullName: "Kuryer Elvin",
      role: "COURIER",
    },
  });

  await prisma.courier.upsert({
    where: { userId: courierUser.id },
    update: { isActive: true },
    create: { userId: courierUser.id, isOnline: false, isActive: true },
  });

  await prisma.promoCode.upsert({
    where: { code: "IMISLI10" },
    update: {},
    create: {
      code: "IMISLI10",
      type: "PERCENT",
      valueAzn: 10,
      maxUses: 1000,
    },
  });

  for (let d = 0; d <= 6; d++) {
    await prisma.restaurantHours.upsert({
      where: { restaurantId_weekday: { restaurantId: restaurant.id, weekday: d } },
      update: {},
      create: {
        restaurantId: restaurant.id,
        weekday: d,
        openMinute: 9 * 60,
        closeMinute: 23 * 60,
      },
    });
  }

  console.log("Seed OK. Admin:", admin.phone, "| Restoran:", restaurant.name, "| Kuryer:", courierUser.phone);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });