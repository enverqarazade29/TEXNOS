import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "./config";

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("texfood_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function login(phone: string, password: string) {
  const { data } = await api.post("/auth/login", { phone, password });
  await SecureStore.setItemAsync("texfood_token", data.token);
  return data.user as { role: string };
}

export async function setCourierOnline(isOnline: boolean) {
  const { data } = await api.patch("/courier/me", { isOnline });
  return data;
}

export async function sendLocation(lat: number, lng: number) {
  await api.patch("/courier/location", { lat, lng });
}

export type CourierOrderRef = {
  id: string;
  status: string;
  deliveryLine: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  totalAzn: string;
  restaurant: { name: string; address: string; lat?: number | null; lng?: number | null };
  customer: { fullName: string; phone: string };
};

export type CourierOffer = {
  order: CourierOrderRef;
  secondsLeft: number;
  distanceKm: number;
};

export async function fetchCurrentOffer() {
  const { data } = await api.get<CourierOffer | null>("/courier/offer/current");
  return data;
}

export async function acceptOffer(orderId: string) {
  await api.post(`/courier/offer/${orderId}/accept`);
}

export async function rejectOffer(orderId: string) {
  await api.post(`/courier/offer/${orderId}/reject`);
}

export async function fetchMyCourierOrders() {
  const { data } = await api.get("/courier/orders/mine");
  return data;
}

export async function markDelivered(orderId: string) {
  const { data } = await api.patch(`/courier/orders/${orderId}`, { status: "DELIVERED" });
  return data;
}