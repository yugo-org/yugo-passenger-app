import { useMemo, useRef } from "react";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { regionForPoints, KATHMANDU } from "@/lib/geo";
import { useColors } from "@/hooks/use-colors";
import type { Stop } from "@/lib/api/types";

interface NearbyStopsMapProps {
  stops: Stop[];
  userCoords: { latitude: number; longitude: number } | null;
  /** Stop to highlight (e.g. the detected nearest stop). */
  highlightStopId?: string | null;
  onSelectStop: (stop: Stop) => void;
  height?: number;
}

/**
 * Overview map for the route planner: shows the rider's location and nearby stops
 * before any journey is searched. Tapping a stop marker selects it as the origin.
 */
export function NearbyStopsMap({
  stops,
  userCoords,
  highlightStopId,
  onSelectStop,
  height = 220,
}: NearbyStopsMapProps) {
  const colors = useColors();
  const mapRef = useRef<MapView>(null);

  // Cap markers so a big stop list doesn't choke the map.
  const shown = stops.slice(0, 40);

  const region = useMemo(() => {
    const points = shown.map((s) => ({ latitude: s.latitude, longitude: s.longitude }));
    if (userCoords) points.push(userCoords);
    return points.length ? regionForPoints(points) : KATHMANDU;
  }, [shown, userCoords]);

  return (
    <MapView
      ref={mapRef}
      provider={PROVIDER_DEFAULT}
      style={{ width: "100%", height, borderRadius: 12 }}
      initialRegion={region}
      onMapReady={() => mapRef.current?.animateToRegion(region, 0)}
      showsUserLocation={!!userCoords}
    >
      {shown.map((stop) => (
        <Marker
          key={stop.stopId}
          coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
          title={stop.name}
          description={stop.landmark ?? undefined}
          pinColor={stop.stopId === highlightStopId ? colors.primary : undefined}
          onCalloutPress={() => onSelectStop(stop)}
          onPress={() => onSelectStop(stop)}
        />
      ))}
    </MapView>
  );
}
