import { useMemo } from "react";
import { StyleSheet } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, Region } from "react-native-maps";

export interface LiveBusMarker {
  busId: string;
  latitude: number;
  longitude: number;
  seen?: string | null;
}

interface LiveBusesMapProps {
  initialRegion: Region;
  region: Region;
  path: { latitude: number; longitude: number }[];
  markers: LiveBusMarker[];
  strokeColor: string;
}

export function LiveBusesMap({ initialRegion, region, path, markers, strokeColor }: LiveBusesMapProps) {
  // The positions feed returns a bus's whole trail, so the same busId arrives many times.
  // Drawing them all stacks markers on one pin and gives React duplicate keys; keep only
  // each bus's most recent fix.
  const latestPerBus = useMemo(() => {
    const byBus = new Map<string, LiveBusMarker>();
    for (const bus of markers) {
      const seen = byBus.get(bus.busId);
      const newer = !seen || (bus.seen && seen.seen ? bus.seen > seen.seen : true);
      if (newer) byBus.set(bus.busId, bus);
    }
    return [...byBus.values()];
  }, [markers]);

  return (
    <MapView
      provider={PROVIDER_DEFAULT}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      region={region}
      showsUserLocation
    >
      {path.length >= 2 && <Polyline coordinates={path} strokeColor={strokeColor} strokeWidth={4} />}
      {latestPerBus.map((b) => (
        <Marker
          key={b.busId}
          coordinate={{ latitude: b.latitude, longitude: b.longitude }}
          title={`Bus ${b.busId}`}
          description={b.seen ? `Last seen ${new Date(b.seen).toLocaleTimeString()}` : "Live"}
          pinColor="green"
        />
      ))}
    </MapView>
  );
}
