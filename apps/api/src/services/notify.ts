import { Expo, type ExpoPushMessage } from "expo-server-sdk";
import { prisma } from "../lib/prisma.js";

const expo = new Expo();

export async function notifyUser(userId: string, title: string, body: string, data?: Record<string, unknown>) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { pushToken: true } });
  const token = user?.pushToken;
  if (!token || !Expo.isExpoPushToken(token)) {
    console.log(`[push-skip] user=${userId} ${title}`);
    return;
  }

  const msg: ExpoPushMessage = {
    to: token,
    sound: "default",
    title,
    body,
    data,
  };

  const chunks = expo.chunkPushNotifications([msg]);
  for (const chunk of chunks) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      for (const t of tickets) {
        if (t.status === "error") console.error("[push-error]", t.message);
      }
    } catch (e) {
      console.error("[push-fail]", e);
    }
  }
}