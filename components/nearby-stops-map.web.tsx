import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";
import type { Stop } from "@/lib/api/types";

interface NearbyStopsMapProps {
  stops: Stop[];
  userCoords: { latitude: number; longitude: number } | null;
  highlightStopId?: string | null;
  onSelectStop: (stop: Stop) => void;
  height?: number;
}

/** Web fallback — the interactive nearby-stops map is native-only. */
export function NearbyStopsMap({ height = 220 }: NearbyStopsMapProps) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface, height, borderRadius: 12 }]}>
      <MaterialIcons name="map" size={32} color={colors.muted} />
      <Text style={[styles.text, { color: colors.muted }]}>
        Nearby stops map is available in the mobile app
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center", gap: 8, padding: 16 },
  text: { fontSize: 12, textAlign: "center" },
});
