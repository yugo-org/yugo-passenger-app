import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";
import type { Journey } from "@/lib/api/types";

interface JourneyMapProps {
  journey: Journey | null;
  height?: number;
}

/**
 * Web fallback — react-native-maps has no web implementation.
 * Shows a lightweight placeholder; the interactive map is native-only.
 */
export function JourneyMap({ journey, height = 260 }: JourneyMapProps) {
  const colors = useColors();
  const stops = journey?.legs
    .filter((leg) => leg.type === "RIDE")
    .flatMap((leg) => [leg.boardStopName, leg.alightStopName])
    .filter(Boolean);

  return (
    <View
      style={[
        styles.container,
        { height, borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    >
      <MaterialIcons name="map" size={40} color={colors.muted} />
      <Text style={[styles.title, { color: colors.foreground }]}>
        Map available in the mobile app
      </Text>
      {stops && stops.length > 0 && (
        <Text style={[styles.subtitle, { color: colors.muted }]}>{stops.join(" → ")}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 12,
    textAlign: "center",
  },
});
