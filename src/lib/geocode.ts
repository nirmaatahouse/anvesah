export interface GeoResult {
  lat: number;
  lng: number;
  displayName: string;
}

export async function geocode(query: string): Promise<GeoResult | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    const res = await fetch(url, {
      headers: { "Accept-Language": "en" },
      next: { revalidate: 86400 }, // cache 24h on server
    });
    const data = await res.json() as Array<{ lat: string; lon: string; display_name: string }>;
    if (!data.length) return null;
    return { lat: Number(data[0].lat), lng: Number(data[0].lon), displayName: data[0].display_name };
  } catch {
    return null;
  }
}

export async function geocodeSuggestions(query: string): Promise<GeoResult[]> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`;
    const res = await fetch(url, { headers: { "Accept-Language": "en" } });
    const data = await res.json() as Array<{ lat: string; lon: string; display_name: string }>;
    return data.map((d) => ({ lat: Number(d.lat), lng: Number(d.lon), displayName: d.display_name }));
  } catch {
    return [];
  }
}
