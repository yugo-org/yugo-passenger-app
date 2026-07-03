import * as Location from "expo-location";

export interface Coords {
  lat: number;
  lon: number;
}

/**
 * Current device position for tap-in/tap-out and nearest-stop lookup.
 * Returns null when permission is denied or the fix fails — callers decide
 * the fallback (the backend tolerates missing coordinates by using stop ids).
 */
export async function getCurrentCoords(): Promise<Coords | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { lat: position.coords.latitude, lon: position.coords.longitude };
  } catch {
    return null;
  }
}
