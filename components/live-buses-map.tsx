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
  return (
    <MapView
      provider={PROVIDER_DEFAULT}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      region={region}
      showsUserLocation
    >
      {path.length >= 2 && <Polyline coordinates={path} strokeColor={strokeColor} strokeWidth={4} />}
      {markers.map((b) => (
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
