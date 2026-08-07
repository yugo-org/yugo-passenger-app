import { useEffect, useRef } from "react";
import MapView, { Marker, Region } from "react-native-maps";

export interface PickedPoint {
  lat: number;
  lon: number;
}

interface PointPickerMapProps {
  initialRegion: Region;
  point: PickedPoint | null;
  onPick: (point: PickedPoint) => void;
  /** Recenter the map here when it changes (e.g. after an in-map search). */
  centerOn?: PickedPoint | null;
}

/** Tap-to-drop-a-pin map used by the route planner's point picker. */
export function PointPickerMap({ initialRegion, point, onPick, centerOn }: PointPickerMapProps) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (!centerOn) return;
    mapRef.current?.animateToRegion(
      {
        latitude: centerOn.lat,
        longitude: centerOn.lon,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      350,
    );
  }, [centerOn]);

  return (
    <MapView
      ref={mapRef}
      style={{ flex: 1 }}
      initialRegion={initialRegion}
      onMapReady={() => mapRef.current?.animateToRegion(initialRegion, 0)}
      onPress={(e) =>
        onPick({
          lat: e.nativeEvent.coordinate.latitude,
          lon: e.nativeEvent.coordinate.longitude,
        })
      }
    >
      {point && <Marker coordinate={{ latitude: point.lat, longitude: point.lon }} />}
    </MapView>
  );
}
