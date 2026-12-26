/** Telefonda test: kompüterin Wi‑Fi IP-si (API `npm run dev` ilə işləməlidir). Emulyatorda Android üçün bəzən `10.0.2.2`. */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.76:3000";

export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "";
export const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "";
export const GOOGLE_ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? "";

export const socialAuthConfigured = !!(
  GOOGLE_WEB_CLIENT_ID ||
  GOOGLE_IOS_CLIENT_ID ||
  GOOGLE_ANDROID_CLIENT_ID
);