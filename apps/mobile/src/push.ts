import * as Notifications from "expo-notifications";
import { api } from "./api/client";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerPushToken() {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let final = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      final = status;
    }
    if (final !== "granted") return;

    const token = (await Notifications.getExpoPushTokenAsync()).data;
    await api.post("/me/push-token", { token });
  } catch {
    // Expo Go / simulyatorda push token bəzən alınmır — app işləməyə davam edir
  }
}