import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";
import type { LiveBusMarker } from "./live-buses-map";

interface LiveBusesMapProps {
  initialRegion: unknown;
  region: unknown;
  path: unknown[];
  markers: LiveBusMarker[];
  strokeColor: string;
}

/** Web fallback — the live bus map is native-only. */
export function LiveBusesMap(_props: LiveBusesMapProps) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <MaterialIcons name="map" size={40} color={colors.muted} />
      <Text style={[styles.text, { color: colors.muted }]}>
        Live bus map is available in the mobile app
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 24 },
  text: { fontSize: 13, textAlign: "center" },
});
