import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "../config";

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("texfood_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export type User = { id: string; phone: string; fullName: string; role: string };

export async function login(phone: string, password: string) {
  const { data } = await api.post<{ token: string; user: User }>("/auth/login", { phone, password });
  await SecureStore.setItemAsync("texfood_token", data.token);
  return data.user;
}

export async function sendPhoneOtp(phone: string, purpose: "register" | "login") {
  const { data } = await api.post<{ ok: boolean; expiresInSec: number; devCode?: string }>(
    "/auth/otp/send",
    { phone: phone.trim(), purpose },
  );
  return data;
}

export async function loginWithOtp(phone: string, code: string) {
  const { data } = await api.post<{ token: string; user: User }>("/auth/otp/login", {
    phone: phone.trim(),
    code: code.trim(),
  });
  await SecureStore.setItemAsync("texfood_token", data.token);
  return data.user;
}

export async function register(input: {
  phone: string;
  password: string;
  fullName: string;
  code: string;
}) {
  const { data } = await api.post<{ token: string; user: User }>("/auth/register", {
    ...input,
    phone: input.phone.trim(),
    code: input.code.trim(),
  });
  await SecureStore.setItemAsync("texfood_token", data.token);
  return data.user;
}

export async function loginSocial(
  provider: "google" | "apple",
  idToken: string,
  fullName?: string,
) {
  const { data } = await api.post<{ token: string; user: User }>("/auth/social", {
    provider,
    idToken,
    fullName,
  });
  await SecureStore.setItemAsync("texfood_token", data.token);
  return data.user;
}

export async function logout() {
  await SecureStore.deleteItemAsync("texfood_token");
}

export type Restaurant = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  imageUrl: string | null;
  rating?: { average: number | null; count: number };
};

export async function fetchRestaurants() {
  const { data } = await api.get<Restaurant[]>("/restaurants");
  return data;
}

export type PopularItem = MenuItem & {
  category: {
    restaurant: { id: string; name: string; imageUrl: string | null };
  };
};

export async function fetchPopularItems() {
  const { data } = await api.get<PopularItem[]>("/restaurants/popular-items");
  return data;
}

export type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceAzn: string;
  imageUrl: string | null;
};

export type MenuCategory = { id: string; name: string; items: MenuItem[] };

export async function fetchMenu(restaurantId: string) {
  const { data } = await api.get<{ id: string; name: string; categories: MenuCategory[] }>(
    `/restaurants/${restaurantId}/menu`,
  );
  return data;
}

export async function createOrder(body: {
  restaurantId: string;
  deliveryLine: string;
  deliveryLat?: number;
  deliveryLng?: number;
  paymentMethod: "CASH" | "TRANSFER" | "CARD";
  items: { menuItemId: string; quantity: number }[];
  note?: string;
  promoCode?: string;
}) {
  const { data } = await api.post<{ id: string }>("/orders", body);
  return data;
}

export async function confirmCardPayment(
  orderId: string,
  card: { cardNumber: string; expiry: string; cvc: string },
) {
  const { data } = await api.post("/payments/card/confirm", { orderId, ...card });
  return data;
}

export async function submitReview(orderId: string, rating: number, comment?: string) {
  const { data } = await api.post(`/reviews/${orderId}`, { rating, comment });
  return data;
}

export type OrderTrack = {
  id: string;
  status: string;
  totalAzn: string;
  paymentMethod: string;
  paymentStatus?: string;
  deliveryLine?: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  restaurantLat?: number | null;
  restaurantLng?: number | null;
  estimatedReadyAt?: string | null;
  cancelReason?: string | null;
  restaurantName?: string;
  courier?: { lat: number | null; lng: number | null; updatedAt?: string } | null;
  canReview?: boolean;
  review?: { rating: number; comment: string | null } | null;
  steps: { key: string; label: string; done: boolean; current: boolean }[];
};

export async function fetchMyOrders() {
  const { data } = await api.get<OrderTrack[]>("/orders/mine");
  return data;
}

export async function fetchOrder(orderId: string) {
  const { data } = await api.get<OrderTrack>(`/orders/${orderId}`);
  return data;
}