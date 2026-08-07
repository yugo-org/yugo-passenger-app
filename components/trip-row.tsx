import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";
import type { TripResponse } from "@/lib/api/types";

const STATUS_META = {
  COMPLETED: { label: "Completed", icon: "check-circle" as const },
  STARTED: { label: "In progress", icon: "directions-bus" as const },
  CANCELLED: { label: "Cancelled", icon: "cancel" as const },
};

function formatDuration(startedAt: string, completedAt: string | null): string | null {
  if (!completedAt) return null;
  const minutes = Math.round((new Date(completedAt).getTime() - new Date(startedAt).getTime()) / 60_000);
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

interface TripRowProps {
  trip: TripResponse;
  onPress?: () => void;
}

export function TripRow({ trip, onPress }: TripRowProps) {
  const colors = useColors();
  const meta = STATUS_META[trip.status];
  const started = new Date(trip.startedAt);
  const duration = formatDuration(trip.startedAt, trip.completedAt);
  const fare = trip.discountedFare ?? trip.baseFare;
  const hasDiscount = trip.discountedFare != null && trip.baseFare != null && trip.discountedFare < trip.baseFare;

  const statusColor =
    trip.status === "COMPLETED" ? colors.success : trip.status === "CANCELLED" ? colors.muted : colors.primary;

  const styles = StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      gap: 10,
    },
    iconWrap: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: `${statusColor}1A`,
    },
    info: { flex: 1, minWidth: 0 },
    dateRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    date: { fontSize: 12, fontWeight: "600", color: colors.foreground },
    meta: { fontSize: 11, color: colors.muted, marginTop: 1 },
    fareBlock: { alignItems: "flex-end" },
    fare: { fontSize: 13, fontWeight: "700", color: colors.foreground },
    fareStrike: {
      fontSize: 10,
      color: colors.muted,
      textDecorationLine: "line-through",
    },
    statusLabel: { fontSize: 10, fontWeight: "600", color: statusColor },
  });

  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <View style={styles.iconWrap}>
        <MaterialIcons name={meta.icon} size={16} color={statusColor} />
      </View>
      <View style={styles.info}>
        <View style={styles.dateRow}>
          <Text style={styles.date} numberOfLines={1}>
            {started.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            {" · "}
            {started.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {meta.label}
          {duration ? ` · ${duration}` : ""}
        </Text>
      </View>
      <View style={styles.fareBlock}>
        {fare !== null ? (
          <>
            <Text style={styles.fare}>NPR {Number(fare).toFixed(2)}</Text>
            {hasDiscount && <Text style={styles.fareStrike}>NPR {Number(trip.baseFare).toFixed(2)}</Text>}
          </>
        ) : (
          <Text style={styles.statusLabel}>{meta.label}</Text>
        )}
      </View>
    </Pressable>
  );
}
