/** Ünvan mətnindən koordinat (kuryer / Waze üçün ehtiyat) */
export async function geocodeDeliveryLine(line: string): Promise<{ lat: number; lng: number } | null> {
  const q = `${line.trim()}, İmişli, Azerbaijan`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "TEXFOOD-API/1.0 (delivery)" } });
    if (!res.ok) return null;
    const data = (await res.json()) as { lat: string; lon: string }[];
    if (!data[0]) return null;
    const lat = Number(data[0].lat);
    const lng = Number(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}