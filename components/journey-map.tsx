import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, Region } from "react-native-maps";
import { useColors } from "@/hooks/use-colors";
import { useRouteBusPositions } from "@/hooks/queries/use-tracking";
import type { Journey } from "@/lib/api/types";

const KATHMANDU: Region = {
  latitude: 27.7089,
  longitude: 85.3206,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

interface JourneyMapProps {
  journey: Journey | null;
  height?: number;
}

interface LatLng {
  latitude: number;
  longitude: number;
}

function legCoordinates(path: number[][] | null): LatLng[] {
  if (!path) return [];
  return path
    .filter((pair) => Array.isArray(pair) && pair.length >= 2)
    .map(([lat, lon]) => ({ latitude: lat, longitude: lon }));
}

function regionForPoints(points: LatLng[]): Region {
  if (points.length === 0) return KATHMANDU;
  const lats = points.map((p) => p.latitude);
  const lons = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max(0.02, (maxLat - minLat) * 1.5),
    longitudeDelta: Math.max(0.02, (maxLon - minLon) * 1.5),
  };
}

/**
 * Map of a planned journey: leg polylines, board/alight markers, and live
 * bus positions for the first ride leg's route (polled while visible).
 */
export function JourneyMap({ journey, height = 260 }: JourneyMapProps) {
  const colors = useColors();

  const rideLegs = useMemo(
    () => journey?.legs.filter((leg) => leg.type === "RIDE") ?? [],
    [journey],
  );
  const firstRouteId = rideLegs[0]?.routeId ?? null;
  const { data: buses } = useRouteBusPositions(firstRouteId);

  const legLines = useMemo(
    () =>
      rideLegs
        .map((leg, index) => ({ key: `${leg.routeId}-${index}`, coords: legCoordinates(leg.path) }))
        .filter((line) => line.coords.length >= 2),
    [rideLegs],
  );

  // Walking legs (e.g. the egress walk to the destination point). May have no `path`,
  // so fall back to a straight line between the leg's start and end points.
  const walkLines = useMemo(
    () =>
      (journey?.legs ?? [])
        .map((leg, index) => {
          if (leg.type !== "WALK") return null;
          let coords = legCoordinates(leg.path);
          if (coords.length < 2 && leg.start && leg.end) {
            coords = [
              { latitude: leg.start.lat, longitude: leg.start.lon },
              { latitude: leg.end.lat, longitude: leg.end.lon },
            ];
          }
          return coords.length >= 2 ? { key: `walk-${index}`, coords } : null;
        })
        .filter((l): l is { key: string; coords: LatLng[] } => l !== null),
    [journey],
  );

  // Final destination marker (end of the last leg — the actual place, not just a stop).
  const destMarker = useMemo(() => {
    const legs = journey?.legs ?? [];
    const last = legs[legs.length - 1];
    return last?.end ? { latitude: last.end.lat, longitude: last.end.lon } : null;
  }, [journey]);

  const stopMarkers = useMemo(() => {
    const markers: { key: string; coord: LatLng; title: string }[] = [];
    for (const [index, leg] of rideLegs.entries()) {
      if (leg.start) {
        markers.push({
          key: `board-${index}`,
          coord: { latitude: leg.start.lat, longitude: leg.start.lon },
          title: leg.boardStopName ?? leg.start.name,
        });
      }
      if (leg.end) {
        markers.push({
          key: `alight-${index}`,
          coord: { latitude: leg.end.lat, longitude: leg.end.lon },
          title: leg.alightStopName ?? leg.end.name,
        });
      }
    }
    return markers;
  }, [rideLegs]);

  const region = useMemo(() => {
    const all = [
      ...legLines.flatMap((line) => line.coords),
      ...walkLines.flatMap((line) => line.coords),
      ...stopMarkers.map((m) => m.coord),
    ];
    return regionForPoints(all);
  }, [legLines, walkLines, stopMarkers]);

  return (
    <View style={[styles.container, { height, borderColor: colors.border }]}>
      <MapView
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={KATHMANDU}
        region={region}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
      >
        {legLines.map((line) => (
          <Polyline
            key={line.key}
            coordinates={line.coords}
            strokeColor={colors.primary}
            strokeWidth={4}
          />
        ))}
        {walkLines.map((line) => (
          <Polyline
            key={line.key}
            coordinates={line.coords}
            strokeColor={colors.muted}
            strokeWidth={3}
            lineDashPattern={[6, 6]}
          />
        ))}
        {stopMarkers.map((marker) => (
          <Marker key={marker.key} coordinate={marker.coord} title={marker.title} />
        ))}
        {destMarker && <Marker coordinate={destMarker} title="Destination" pinColor="red" />}
        {(buses ?? []).map((bus) => (
          <Marker
            key={bus.busId}
            coordinate={{ latitude: bus.lat, longitude: bus.lon }}
            title={`Bus ${bus.busId}`}
            pinColor="green"
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
  },
});
