import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { ScreenContainer } from "@/components/screen-container";
import { LiveBusesMap } from "@/components/live-buses-map";
import { Button } from "@/components/ui/button";
import { showAlert } from "@/lib/alert";
import { useColors } from "@/hooks/use-colors";
import { useTripDetail } from "@/hooks/queries/use-trips";
import { useRouteDetail } from "@/hooks/queries/use-routes";
import { useRouteBusPositions } from "@/hooks/queries/use-tracking";
import { parseRoutePath, regionForPoints, KATHMANDU } from "@/lib/geo";

const STATUS_META: Record<string, { label: string; icon: keyof typeof MaterialIcons.glyphMap }> = {
  COMPLETED: { label: "Completed", icon: "check-circle" },
  CANCELLED: { label: "Cancelled", icon: "cancel" },
  STARTED: { label: "In progress", icon: "directions-bus" },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(startedAt: string, completedAt: string | null): string {
  if (!completedAt) return "—";
  const minutes = Math.round((new Date(completedAt).getTime() - new Date(startedAt).getTime()) / 60_000);
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export default function TripDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip, isLoading, isError } = useTripDetail(tripId ?? null);
  const isLive = trip?.status === "STARTED";

  const { data: routeDetail } = useRouteDetail(isLive ? (trip?.routeId ?? null) : null);
  const { data: routeBuses } = useRouteBusPositions(isLive ? (trip?.routeId ?? null) : null);

  const path = useMemo(() => parseRoutePath(routeDetail?.path ?? null), [routeDetail]);
  const markers = useMemo(
    () => (routeBuses ?? []).map((b) => ({ busId: b.busId, latitude: b.lat, longitude: b.lon, seen: b.observedAt })),
    [routeBuses],
  );
  const region = useMemo(() => regionForPoints(path.length >= 2 ? path : markers), [path, markers]);

  const fare = trip ? (trip.discountedFare ?? trip.baseFare) : null;
  const discounted =
    trip && trip.baseFare != null && trip.discountedFare != null && trip.discountedFare < trip.baseFare;
  const meta = trip ? STATUS_META[trip.status] : null;

  // No vehicle registration number in the API — an id fragment means nothing to a rider.
  const tags = trip
    ? [trip.routeCode ? `Route ${trip.routeCode}` : null, trip.fareMode].filter(
        (t): t is string => Boolean(t),
      )
    : [];

  /** A rider needs a record of what they were charged — expense claims, disputes. */
  const saveReceipt = async () => {
    if (!trip) return;
    const html = `
      <html><body style="font-family:-apple-system,Helvetica,sans-serif;padding:40px">
        <h2 style="margin:0 0 4px">Yugo trip receipt</h2>
        <p style="color:#666;margin:0 0 24px">${formatDate(trip.startedAt)}</p>
        <h1 style="margin:0 0 24px">${trip.currency} ${Number(fare ?? 0).toFixed(2)}</h1>
        <table style="border-collapse:collapse;font-size:14px">
          <tr><td style="color:#666;padding:6px 24px 6px 0">Route</td><td>${[trip.routeCode, trip.routeName].filter(Boolean).join(" · ") || "—"}</td></tr>
          <tr><td style="color:#666;padding:6px 24px 6px 0">Boarded</td><td>${trip.startStop?.name ?? "Not recorded"} at ${formatTime(trip.startedAt)}</td></tr>
          <tr><td style="color:#666;padding:6px 24px 6px 0">Alighted</td><td>${trip.endStop?.name ?? "Not recorded"} at ${formatTime(trip.completedAt)}</td></tr>
          <tr><td style="color:#666;padding:6px 24px 6px 0">Duration</td><td>${formatDuration(trip.startedAt, trip.completedAt)}</td></tr>
          <tr><td style="color:#666;padding:6px 24px 6px 0">Fare charged</td><td>${trip.currency} ${Number(fare ?? 0).toFixed(2)}</td></tr>
        </table>
        <p style="color:#999;font-size:12px;margin-top:32px">Trip ${trip.tripId}</p>
      </body></html>`;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
    } catch {
      showAlert("Could not save", "Try again.");
    }
  };

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 16, paddingHorizontal: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    center: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
    muted: { color: colors.muted, fontSize: 14 },

    hero: {
      marginHorizontal: 16,
      marginBottom: 16,
      borderRadius: 20,
      padding: 20,
    },
    heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(255,255,255,0.18)",
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
    },
    statusPillText: { color: colors.background, fontWeight: "700", fontSize: 12 },
    heroDate: { color: colors.background, opacity: 0.75, fontSize: 12, fontWeight: "600" },
    fareLabel: { color: colors.background, opacity: 0.75, fontSize: 12, marginTop: 18, marginBottom: 4 },
    fareValue: { color: colors.background, fontSize: 34, fontWeight: "800" },
    fareStrike: { color: colors.background, opacity: 0.6, fontSize: 13, textDecorationLine: "line-through", marginTop: 2 },

    journey: {
      marginHorizontal: 16,
      marginBottom: 16,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
    },
    stopRow: { flexDirection: "row", gap: 12 },
    stopMarkerCol: { alignItems: "center", width: 16 },
    stopDot: { width: 10, height: 10, borderRadius: 5 },
    stopLine: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 2 },
    stopTextCol: { flex: 1, paddingBottom: 18 },
    stopLabel: { fontSize: 11, color: colors.muted, marginBottom: 2 },
    stopName: { fontSize: 14, fontWeight: "600", color: colors.foreground },
    stopTime: { fontSize: 12, color: colors.muted, marginTop: 2 },

    statsRow: {
      flexDirection: "row",
      marginHorizontal: 16,
      marginBottom: 16,
      gap: 8,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 14,
      alignItems: "center",
    },
    statValue: { fontSize: 15, fontWeight: "700", color: colors.foreground },
    statLabel: { fontSize: 11, color: colors.muted, marginTop: 4 },

    mapWrap: {
      height: 220,
      marginHorizontal: 16,
      marginBottom: 16,
      borderRadius: 16,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    receiptRow: { marginHorizontal: 16, marginBottom: 16 },
    tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginHorizontal: 16 },
    tag: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tagText: { fontSize: 11, fontWeight: "600", color: colors.muted },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={styles.title}>Trip details</Text>
        </View>

        {isLoading && (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.muted}>Loading trip…</Text>
          </View>
        )}

        {isError && !isLoading && (
          <View style={styles.center}>
            <MaterialIcons name="error-outline" size={40} color={colors.muted} />
            <Text style={styles.muted}>Could not load this trip.</Text>
          </View>
        )}

        {trip && meta && (
          <>
            <LinearGradient
              colors={[colors.primary, colors.primaryLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View style={styles.heroTopRow}>
                <View style={styles.statusPill}>
                  <MaterialIcons name={meta.icon} size={14} color={colors.background} />
                  <Text style={styles.statusPillText}>{meta.label}</Text>
                </View>
                <Text style={styles.heroDate}>{formatDate(trip.startedAt)}</Text>
              </View>
              <Text style={styles.fareLabel}>{discounted ? "You paid" : "Fare"}</Text>
              <Text style={styles.fareValue}>
                {fare != null ? `${trip.currency} ${Number(fare).toFixed(2)}` : "—"}
              </Text>
              {discounted && (
                <Text style={styles.fareStrike}>
                  {trip.currency} {Number(trip.baseFare).toFixed(2)}
                </Text>
              )}
            </LinearGradient>

            {isLive && (
              <View style={styles.mapWrap}>
                <LiveBusesMap
                  initialRegion={KATHMANDU}
                  region={region}
                  path={path}
                  markers={markers}
                  strokeColor={colors.primary}
                />
              </View>
            )}

            <View style={styles.journey}>
              <View style={styles.stopRow}>
                <View style={styles.stopMarkerCol}>
                  <View style={[styles.stopDot, { backgroundColor: colors.primary }]} />
                  <View style={styles.stopLine} />
                </View>
                <View style={styles.stopTextCol}>
                  <Text style={styles.stopLabel}>Boarded</Text>
                  <Text style={styles.stopName}>{trip.startStop?.name ?? "Stop not recorded"}</Text>
                  <Text style={styles.stopTime}>{formatTime(trip.startedAt)}</Text>
                </View>
              </View>
              <View style={styles.stopRow}>
                <View style={styles.stopMarkerCol}>
                  <View style={[styles.stopDot, { backgroundColor: colors.muted }]} />
                </View>
                <View style={[styles.stopTextCol, { paddingBottom: 0 }]}>
                  <Text style={styles.stopLabel}>{trip.completedAt ? "Alighted" : "Status"}</Text>
                  <Text style={styles.stopName}>
                    {trip.endStop?.name ?? (trip.completedAt ? "Stop not recorded" : "Trip in progress")}
                  </Text>
                  <Text style={styles.stopTime}>{formatTime(trip.completedAt)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{formatDuration(trip.startedAt, trip.completedAt)}</Text>
                <Text style={styles.statLabel}>Duration</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{formatTime(trip.startedAt)}</Text>
                <Text style={styles.statLabel}>Started</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{formatTime(trip.completedAt)}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
            </View>

            {trip.status === "COMPLETED" && (
              <View style={styles.receiptRow}>
                <Button onPress={() => void saveReceipt()} variant="secondary" fullWidth>
                  Save receipt
                </Button>
              </View>
            )}

            {tags.length > 0 && (
              <View style={styles.tagsRow}>
                {tags.map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
