import { apiClient } from "@/lib/api/client";
import { env } from "@/config/env";

/** A place suggestion from the backend proxy (Baato + OSM fallback). */
export interface PlaceResult {
  placeId: number | null;
  name: string;
  address: string | null;
  lat: number | null;
  lon: number | null;
}

// A few Kathmandu landmarks so the planner still works in mock mode.
const MOCK_PLACES: PlaceResult[] = [
  { placeId: 1, name: "Ratna Park", address: "Kathmandu", lat: 27.7041, lon: 85.3145 },
  { placeId: 2, name: "Lagankhel", address: "Lalitpur", lat: 27.6677, lon: 85.3221 },
  { placeId: 3, name: "Tribhuvan Airport", address: "Kathmandu", lat: 27.6966, lon: 85.3591 },
  { placeId: 4, name: "Budhanilkantha", address: "Kathmandu", lat: 27.7797, lon: 85.3618 },
];

/**
 * Place search / geocoding via the yugo backend proxy. The Baato key stays server-side —
 * the app never holds it. Public endpoints (no auth). Baato search results carry no
 * coordinates; call resolvePlace() with the chosen placeId to get lat/lon.
 */
export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  if (env.useMocks) {
    const q = query.toLowerCase();
    return MOCK_PLACES.filter((p) => p.name.toLowerCase().includes(q));
  }
  const { data } = await apiClient.get<PlaceResult[]>("/api/v1/places/search", {
    params: { q: query },
  });
  return data ?? [];
}

/** Resolve a Baato placeId to coordinates (called when the user taps a suggestion). */
export async function resolvePlace(placeId: number): Promise<PlaceResult | null> {
  if (env.useMocks) {
    return MOCK_PLACES.find((p) => p.placeId === placeId) ?? null;
  }
  try {
    const { data } = await apiClient.get<PlaceResult>("/api/v1/places/resolve", {
      params: { placeId },
    });
    return data;
  } catch {
    return null;
  }
}

/** Reverse geocode a point to a place name. */
export async function reverseGeocode(lat: number, lon: number): Promise<PlaceResult | null> {
  if (env.useMocks) {
    return { placeId: null, name: "Selected point", address: null, lat, lon };
  }
  try {
    const { data } = await apiClient.get<PlaceResult>("/api/v1/places/reverse", {
      params: { lat, lon },
    });
    return data;
  } catch {
    return null;
  }
}
