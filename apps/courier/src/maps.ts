import { Alert, Linking } from "react-native";

export function normalizeTel(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

export async function callPhone(phone: string | undefined | null) {
  if (!phone?.trim()) {
    Alert.alert("Telefon yoxdur", "Müştəri nömrəsi API-dən gəlməyib.");
    return;
  }
  const url = `tel:${normalizeTel(phone)}`;
  const ok = await Linking.canOpenURL(url);
  if (!ok) {
    Alert.alert("Zəng mümkün deyil", phone);
    return;
  }
  await Linking.openURL(url);
}

/** Müştəri çatdırılma nöqtəsi — əsas "Sifarişə get" düyməsi */
export async function openWazeToCustomerDelivery(order: {
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  deliveryLine?: string | null;
}) {
  return openWaze({
    lat: order.deliveryLat,
    lng: order.deliveryLng,
    address: order.deliveryLine,
    label: "Müştəri ünvanı",
  });
}

/** Waze-də birbaşa naviqasiya (quraşdırılıbsa tətbiqi açır) */
export async function openWaze(opts: {
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
  label?: string;
}) {
  const { lat, lng, address, label } = opts;
  let url: string | null = null;

  if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    url = `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
  } else if (address?.trim()) {
    url = `https://waze.com/ul?q=${encodeURIComponent(address.trim())}&navigate=yes`;
  }

  if (!url) {
    Alert.alert("Ünvan yoxdur", label ? `${label} üçün GPS və ya ünvan tapılmadı` : "Koordinat tapılmadı");
    return;
  }

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Waze", "Waze açılmadı. Google Play / App Store-dan Waze quraşdırın.");
  }
}