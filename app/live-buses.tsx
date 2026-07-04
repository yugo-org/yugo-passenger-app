import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, Region } from "react-native-maps";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useRoutes, useRouteDetail } from "@/hooks/queries/use-routes";
import { useRouteBusPositions, useAllBusPositions } from "@/hooks/queries/use-tracking";

const ALL = "ALL";

const KATHMANDU: Region = { latitude: 27.7089, longitude: 85.3206, latitudeDelta: 0.12, longitudeDelta: 0.12 };

// The backend serializes route path GeoJSON as [lon, lat].
function parsePath(geojson: string | null): { latitude: number; longitude: number }[] {
  if (!geojson) return [];
  try {
    const g = JSON.parse(geojson);
    const coords: number[][] = g?.coordinates ?? [];
    return coords
      .filter((c) => Array.isArray(c) && c.length >= 2)
      .map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
  } catch {
    return [];
  }
}

function regionFor(points: { latitude: number; longitude: number }[]): Region {
  if (points.length === 0) return KATHMANDU;
  const lats = points.map((p) => p.latitude);
  const lons = points.map((p) => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max(0.02, (maxLat - minLat) * 1.4),
    longitudeDelta: Math.max(0.02, (maxLon - minLon) * 1.4),
  };
}

export default function LiveBusesScreen() {
  const colors = useColors();
  const router = useRouter();
  const { data: routesPage, isLoading: routesLoading } = useRoutes();
  const routes = routesPage?.content ?? [];

  // selection: ALL sentinel = fleet-wide view, otherwise a routeId
  const [selection, setSelection] = useState<string | null>(null);
  const effective = selection ?? routes[0]?.routeId ?? null;
  const allMode = effective === ALL;
  const activeRouteId = allMode ? null : effective;

  const { data: detail } = useRouteDetail(activeRouteId);
  const { data: routeBuses } = useRouteBusPositions(activeRouteId);
  const { data: fleet } = useAllBusPositions(allMode);

  const path = useMemo(() => (allMode ? [] : parsePath(detail?.path ?? null)), [allMode, detail]);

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
    () => regionFor(path.length >= 2 ? path : markers),
    [path, markers],
  );

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 12, paddingHorizontal: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    chips: { paddingHorizontal: 16, paddingBottom: 8, gap: 8, flexDirection: "row" },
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
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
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
              <MapView
                provider={PROVIDER_DEFAULT}
                style={StyleSheet.absoluteFill}
                initialRegion={KATHMANDU}
                region={region}
                showsUserLocation
              >
                {path.length >= 2 && (
                  <Polyline coordinates={path} strokeColor={colors.primary} strokeWidth={4} />
                )}
                {markers.map((b) => (
                  <Marker
                    key={b.busId}
                    coordinate={{ latitude: b.latitude, longitude: b.longitude }}
                    title={`Bus ${b.busId}`}
                    description={b.seen ? `Last seen ${new Date(b.seen).toLocaleTimeString()}` : "Live"}
                    pinColor="green"
                  />
                ))}
              </MapView>
            </View>
          </>
        )}
      </View>
    </ScreenContainer>
  );
}
