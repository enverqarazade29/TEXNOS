import * as Location from "expo-location";

export type DeliveryCoords = { lat: number; lng: number; source: "gps" | "geocode" };

/** Müştəri ünvanı — GPS və ya mətn üzrə koordinat (kuryerə avtomatik gedir) */
export async function resolveDeliveryCoordinates(deliveryLine: string): Promise<DeliveryCoords | null> {
  const trimmed = deliveryLine.trim();
  if (trimmed.length < 5) return null;

  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === "granted") {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      return { lat: pos.coords.latitude, lng: pos.coords.longitude, source: "gps" };
    }
  } catch {
    /* geocode fallback */
  }

  try {
    const results = await Location.geocodeAsync(`${trimmed}, İmişli, Azerbaijan`);
    if (results[0]?.latitude != null && results[0]?.longitude != null) {
      return { lat: results[0].latitude, lng: results[0].longitude, source: "geocode" };
    }
  } catch {
    /* API server geocode edəcək */
  }

  return null;
}