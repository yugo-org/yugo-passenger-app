import type { Region } from "react-native-maps";

/** The backend serializes route path GeoJSON as [lon, lat]. */
export function parseRoutePath(geojson: string | null): { latitude: number; longitude: number }[] {
  if (!geojson) return [];
  try {
    const g = JSON.parse(geojson);
    const coords: number[][] = g?.coordinates ?? [];
    return coords
      .filter((c) => Array.isArray(c) && c.length >= 2)
      .map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
  } catch {
    return [];
  }
}

const KATHMANDU: Region = { latitude: 27.7089, longitude: 85.3206, latitudeDelta: 0.12, longitudeDelta: 0.12 };

export function regionForPoints(points: { latitude: number; longitude: number }[]): Region {
  if (points.length === 0) return KATHMANDU;
  const lats = points.map((p) => p.latitude);
  const lons = points.map((p) => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max(0.02, (maxLat - minLat) * 1.4),
    longitudeDelta: Math.max(0.02, (maxLon - minLon) * 1.4),
  };
}

export { KATHMANDU };
