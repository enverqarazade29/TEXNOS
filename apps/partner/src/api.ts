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

export type PartnerOrder = {
  id: string;
  status: string;
  totalAzn: string;
  deliveryLine: string;
  note: string | null;
  prepMinutes: number | null;
  customer: { fullName: string; phone: string };
  items: { quantity: number; menuItem: { name: string } }[];
};

export async function fetchPartnerOrders() {
  const { data } = await api.get<PartnerOrder[]>("/partner/orders");
  return data;
}

export async function acceptOrder(orderId: string, prepMinutes: number) {
  const { data } = await api.patch(`/partner/orders/${orderId}`, {
    action: "accept",
    prepMinutes,
  });
  return data;
}

export async function rejectOrder(orderId: string, reason: string) {
  const { data } = await api.patch(`/partner/orders/${orderId}`, {
    action: "reject",
    reason,
  });
  return data;
}

export async function advanceOrder(orderId: string, status: "PREPARING" | "READY") {
  const { data } = await api.patch(`/partner/orders/${orderId}`, { action: "status", status });
  return data;
}

export async function fetchPartnerMenu() {
  const { data } = await api.get("/partner/menu");
  return data;
}

export async function updateMenuItem(
  itemId: string,
  patch: { imageUrl?: string | null; priceAzn?: number },
) {
  const { data } = await api.patch(`/partner/menu/items/${itemId}`, patch);
  return data;
}

export async function uploadMenuPhoto(localUri: string) {
  const form = new FormData();
  form.append("file", {
    uri: localUri,
    name: "menu.jpg",
    type: "image/jpeg",
  } as unknown as Blob);
  const { data } = await api.post<{ url: string }>("/partner/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.url;
}