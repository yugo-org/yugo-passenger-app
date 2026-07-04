import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { Card } from "@/components/ui/card";
import { useColors } from "@/hooks/use-colors";
import { useTripDetail } from "@/hooks/queries/use-trips";

export default function TripDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip, isLoading, isError } = useTripDetail(tripId ?? null);

  const fare = trip ? (trip.discountedFare ?? trip.baseFare) : null;
  const discounted =
    trip && trip.baseFare != null && trip.discountedFare != null && trip.discountedFare < trip.baseFare;

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    center: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
    muted: { color: colors.muted, fontSize: 14 },
    routeCard: { marginBottom: 16, padding: 16, gap: 4 },
    routeName: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    routeCode: { fontSize: 12, color: colors.muted, fontWeight: "600" },
    statusPill: { alignSelf: "flex-start", marginTop: 8, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6, fontSize: 11, fontWeight: "700", backgroundColor: colors.primary, color: colors.background },
    section: { marginBottom: 16, padding: 16 },
    sectionTitle: { fontSize: 12, fontWeight: "700", color: colors.muted, marginBottom: 12, textTransform: "uppercase" },
    stopRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
    stopDot: { width: 10, height: 10, borderRadius: 5 },
    stopName: { fontSize: 15, color: colors.foreground, flex: 1 },
    stopTime: { fontSize: 12, color: colors.muted },
    connector: { width: 2, height: 16, backgroundColor: colors.border, marginLeft: 4 },
    fareRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    fareLabel: { fontSize: 14, color: colors.muted },
    fareValue: { fontSize: 14, color: colors.foreground, fontWeight: "600" },
    fareTotal: { fontSize: 18, fontWeight: "800", color: colors.foreground },
    strike: { textDecorationLine: "line-through", color: colors.muted },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 16 }}>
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

        {trip && (
          <>
            <Card style={styles.routeCard}>
              <Text style={styles.routeName}>{trip.routeName || "Bus trip"}</Text>
              {trip.routeCode ? <Text style={styles.routeCode}>{trip.routeCode}</Text> : null}
              <Text style={styles.statusPill}>
                {trip.status.charAt(0) + trip.status.slice(1).toLowerCase()}
              </Text>
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Journey</Text>
              <View style={styles.stopRow}>
                <View style={[styles.stopDot, { backgroundColor: colors.primary }]} />
                <Text style={styles.stopName}>{trip.startStop?.name ?? "Boarding stop"}</Text>
                <Text style={styles.stopTime}>
                  {new Date(trip.startedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
              <View style={styles.connector} />
              <View style={styles.stopRow}>
                <View style={[styles.stopDot, { backgroundColor: colors.muted }]} />
                <Text style={styles.stopName}>{trip.endStop?.name ?? (trip.completedAt ? "Alighting stop" : "In progress")}</Text>
                <Text style={styles.stopTime}>
                  {trip.completedAt
                    ? new Date(trip.completedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
                    : "—"}
                </Text>
              </View>
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Fare</Text>
              {discounted && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>Base fare</Text>
                  <Text style={[styles.fareValue, styles.strike]}>
                    {trip.currency} {Number(trip.baseFare).toFixed(2)}
                  </Text>
                </View>
              )}
              <View style={styles.fareRow}>
                <Text style={styles.fareLabel}>{discounted ? "Discounted fare" : "Total fare"}</Text>
                <Text style={styles.fareTotal}>
                  {fare != null ? `${trip.currency} ${Number(fare).toFixed(2)}` : "—"}
                </Text>
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
