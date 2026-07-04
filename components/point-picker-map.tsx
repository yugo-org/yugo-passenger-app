import { useRef } from "react";
import MapView, { Marker, Region } from "react-native-maps";

export interface PickedPoint {
  lat: number;
  lon: number;
}

interface PointPickerMapProps {
  initialRegion: Region;
  point: PickedPoint | null;
  onPick: (point: PickedPoint) => void;
}

/** Tap-to-drop-a-pin map used by the route planner's point picker. */
export function PointPickerMap({ initialRegion, point, onPick }: PointPickerMapProps) {
  const mapRef = useRef<MapView>(null);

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
