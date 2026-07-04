import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";

export interface PickedPoint {
  lat: number;
  lon: number;
}

interface PointPickerMapProps {
  initialRegion: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
  point: PickedPoint | null;
  onPick: (point: PickedPoint) => void;
}

/** Web fallback — the interactive picker map is native-only. */
export function PointPickerMap(_props: PointPickerMapProps) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <MaterialIcons name="map" size={40} color={colors.muted} />
      <Text style={[styles.text, { color: colors.muted }]}>
        Map point selection is available in the mobile app
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 24 },
  text: { fontSize: 13, textAlign: "center" },
});
