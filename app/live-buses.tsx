import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { LiveBusesMap } from "@/components/live-buses-map";
import { ErrorState } from "@/components/error-state";
import { useColors } from "@/hooks/use-colors";
import { useRoutes, useRouteDetail } from "@/hooks/queries/use-routes";
import { useRouteBusPositions, useAllBusPositions } from "@/hooks/queries/use-tracking";
import { getCurrentCoords } from "@/lib/location";
import { getNearbyRoutes } from "@/lib/api/services/route.service";
import { KATHMANDU, parseRoutePath, regionForPoints } from "@/lib/geo";

const ALL = "ALL";

export default function LiveBusesScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    data: routesPage,
    isLoading: routesLoading,
    isError: routesError,
    refetch: refetchRoutes,
  } = useRoutes({ size: 100 });
  const routes = routesPage?.content ?? [];

  // selection: ALL sentinel = fleet-wide view, otherwise a routeId
  const [selection, setSelection] = useState<string | null>(null);

  // On open, default to the route nearest the user's location (if they allow it).
  // Functional update only sets it while the user hasn't picked a chip yet.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const coords = await getCurrentCoords();
      if (!coords || cancelled) return;
      try {
        const near = await getNearbyRoutes(coords.lat, coords.lon, 1);
        if (!cancelled && near[0]) setSelection((cur) => cur ?? near[0].routeId);
      } catch {
        // no nearby route / offline — keep the default
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const effective = selection ?? routes[0]?.routeId ?? null;
  const allMode = effective === ALL;
  const activeRouteId = allMode ? null : effective;

  const { data: detail } = useRouteDetail(activeRouteId);
  const { data: routeBuses } = useRouteBusPositions(activeRouteId);
  const { data: fleet } = useAllBusPositions(allMode);

  const path = useMemo(() => (allMode ? [] : parseRoutePath(detail?.path ?? null)), [allMode, detail]);

  // Unified marker list — route mode uses per-route positions, all mode uses the fleet.
  const markers = useMemo(() => {
    if (allMode) {
      return (fleet ?? [])
        .filter((b) => b.lat != null && b.lon != null)
        .map((b) => ({ busId: b.busId, latitude: b.lat as number, longitude: b.lon as number, seen: b.lastSeen }));
    }
    return (routeBuses ?? []).map((b) => ({ busId: b.busId, latitude: b.lat, longitude: b.lon, seen: b.observedAt }));
  }, [allMode, fleet, routeBuses]);

  const region = useMemo(
    () => regionForPoints(path.length >= 2 ? path : markers),
    [path, markers],
  );

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, marginBottom: 12, paddingHorizontal: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    chipsScroll: { flexGrow: 0, flexShrink: 0 },
    chips: { paddingHorizontal: 16, paddingBottom: 8, gap: 8, flexDirection: "row", alignItems: "flex-start" },
    chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
    chipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
    chipText: { fontSize: 12, fontWeight: "600", color: colors.foreground },
    chipTextActive: { fontSize: 12, fontWeight: "600", color: colors.background },
    mapWrap: { flex: 1, marginHorizontal: 16, marginBottom: 12, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
    banner: { paddingHorizontal: 16, paddingBottom: 8 },
    bannerText: { fontSize: 12, color: colors.muted },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <View style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={styles.title}>Live buses</Text>
        </View>

        {routesLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : routesError ? (
          <ErrorState message="Could not load routes." onRetry={() => void refetchRoutes()} />
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              contentContainerStyle={styles.chips}
            >
              <Pressable
                style={[styles.chip, allMode && styles.chipActive]}
                onPress={() => setSelection(ALL)}
              >
                <Text style={allMode ? styles.chipTextActive : styles.chipText}>All buses</Text>
              </Pressable>
              {routes.map((r) => {
                const active = r.routeId === effective;
                return (
                  <Pressable
                    key={r.routeId}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setSelection(r.routeId)}
                  >
                    <Text style={active ? styles.chipTextActive : styles.chipText}>{r.code}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.banner}>
              <Text style={styles.bannerText}>
                {markers.length > 0
                  ? `${markers.length} bus${markers.length > 1 ? "es" : ""} live ${allMode ? "across all routes" : "on this route"}`
                  : `No buses reporting ${allMode ? "right now" : "on this route right now"}`}
              </Text>
            </View>

            <View style={styles.mapWrap}>
              <LiveBusesMap
                initialRegion={KATHMANDU}
                region={region}
                path={path}
                markers={markers}
                strokeColor={colors.primary}
              />
            </View>
          </>
        )}
      </View>
    </ScreenContainer>
  );
}
