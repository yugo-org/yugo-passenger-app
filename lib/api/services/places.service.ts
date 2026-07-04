import { apiClient } from "@/lib/api/client";

/** A place suggestion from the backend proxy (Baato + OSM fallback). */
export interface PlaceResult {
  placeId: number | null;
  name: string;
  address: string | null;
  lat: number | null;
  lon: number | null;
}

/**
 * Place search / geocoding via the yugo backend proxy. The Baato key stays server-side —
 * the app never holds it. Public endpoints (no auth). Baato search results carry no
 * coordinates; call resolvePlace() with the chosen placeId to get lat/lon.
 */
export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const { data } = await apiClient.get<PlaceResult[]>("/api/v1/places/search", {
    params: { q: query },
  });
  return data ?? [];
}

/** Resolve a Baato placeId to coordinates (called when the user taps a suggestion). */
export async function resolvePlace(placeId: number): Promise<PlaceResult | null> {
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
  try {
    const { data } = await apiClient.get<PlaceResult>("/api/v1/places/reverse", {
      params: { lat, lon },
    });
    return data;
  } catch {
    return null;
  }
}
