import { AppHeader } from "@/components/app-header";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Modal,
  useWindowDimensions,
} from "react-native";
import { showAlert } from "@/lib/alert";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { TextInput } from "@/components/ui/text-input";
import { Card } from "@/components/ui/card";
import { useStops } from "@/hooks/queries/use-routes";
import { JourneyMap } from "@/components/journey-map";
import { NearbyStopsMap } from "@/components/nearby-stops-map";
import { usePlanJourney } from "@/hooks/queries/use-journey";
import { getNearestStop } from "@/lib/api/services/route.service";
import { searchPlaces, resolvePlace } from "@/lib/api/services/places.service";
import type { PlaceResult } from "@/lib/api/services/places.service";
import { ApiError } from "@/lib/api/client";
import type { Journey, JourneyRequest, RankPreference, Stop } from "@/lib/api/types";
import * as Location from "expo-location";
import { PointPickerMap } from "@/components/point-picker-map";

// An endpoint is either a known transit stop or a free-form point (place / GPS / map tap).
type Endpoint =
  | { kind: "stop"; stop: Stop; label: string }
  | { kind: "point"; lat: number; lon: number; label: string };

type Field = "origin" | "destination";

const KATHMANDU = { latitude: 27.7017, longitude: 85.324, latitudeDelta: 0.08, longitudeDelta: 0.08 };

const PREFERENCES: { key: RankPreference; label: string }[] = [
  { key: "FASTEST", label: "Fastest" },
  { key: "CHEAPEST", label: "Cheapest" },
  { key: "FEWEST_TRANSFERS", label: "Fewer changes" },
];

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}

/**
 * How the arrival estimate was produced, in words a passenger can act on.
 *
 * The API returns the tier name — LIVE, HISTORICAL, DEFAULT and so on. "DEFAULT" reads as
 * a fault rather than what it is: a distance-based estimate used when no bus is reporting
 * on that segment and no measured history exists for it.
 */
function estimateSource(tier: string | null | undefined): string {
  switch (tier) {
    case "ML":
    case "LIVE":
      return "Live estimate";
    case "HISTORICAL":
      return "From past trips";
    case "STATIC":
      return "Measured time";
    default:
      return "Estimated";
  }
}

export default function RouteScreen() {
  const colors = useColors();
  const { data: stopsPage, isLoading: stopsLoading } = useStops();
  const planJourney = usePlanJourney();

  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [origin, setOrigin] = useState<Endpoint | null>(null);
  const [destination, setDestination] = useState<Endpoint | null>(null);
  const [activeField, setActiveField] = useState<Field>("origin");
  const [preference, setPreference] = useState<RankPreference>("FASTEST");
  const [journeys, setJourneys] = useState<Journey[] | null>(null);
  const [selectedRank, setSelectedRank] = useState<number | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [nearestStop, setNearestStop] = useState<Stop | null>(null);
  const didInit = useRef(false);

  // Map picker
  const [mapPickerField, setMapPickerField] = useState<Field | null>(null);
  const [mapPoint, setMapPoint] = useState<{ lat: number; lon: number } | null>(null);
  // In-map search
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerResults, setPickerResults] = useState<PlaceResult[]>([]);
  const [pickerCenter, setPickerCenter] = useState<{ lat: number; lon: number } | null>(null);
  const pickerDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stops = stopsPage?.content ?? [];
  const popularStops = stops.slice(0, 4);

  const activeText = activeField === "origin" ? fromText : toText;
  const activeResolved = activeField === "origin" ? origin : destination;
  const query = !activeResolved && activeText ? activeText : "";
  const suggestions = query
    ? stops.filter((s) => s.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
    : popularStops;
  const suggestionsLabel = query ? "Matching Stops" : "Popular Stops";

  const setEndpoint = (field: Field, ep: Endpoint) => {
    if (field === "origin") {
      setOrigin(ep);
      setFromText(ep.label);
    } else {
      setDestination(ep);
      setToText(ep.label);
    }
    setJourneys(null);
    setSelectedRank(null);
  };

  const selectStop = (stop: Stop) => {
    setEndpoint(activeField, { kind: "stop", stop, label: stop.name });
    if (activeField === "origin" && !destination) setActiveField("destination");
  };

  // On first load, locate the rider and recommend the nearest stop as the origin.
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    (async () => {
      try {
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") {
          status = (await Location.requestForegroundPermissionsAsync()).status;
        }
        if (status !== "granted") return;
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setUserCoords(coords);
        const stop = await getNearestStop(coords.latitude, coords.longitude);
        setNearestStop(stop);
        // Prefill origin only if the rider hasn't already chosen one.
        setOrigin((cur) => cur ?? { kind: "stop", stop, label: stop.name });
        setFromText((cur) => cur || stop.name);
        setActiveField("destination");
      } catch {
        // Location/nearest-stop unavailable — planner still works manually.
      }
    })();
  }, []);

  const handleTextChange = (field: Field, text: string) => {
    setActiveField(field);
    if (field === "origin") {
      setFromText(text);
      setOrigin(null);
    } else {
      setToText(text);
      setDestination(null);
    }
    setJourneys(null);
    setSelectedRank(null);
  };

  const handleSwap = () => {
    setFromText(toText);
    setToText(fromText);
    setOrigin(destination);
    setDestination(origin);
  };

  const fillCurrentLocation = async (field: Field) => {
    setActiveField(field);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        showAlert("Location off", "Allow location access to use your current position.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let label = "Current location";
      try {
        const [place] = await Location.reverseGeocodeAsync(pos.coords);
        if (place) label = place.name ?? place.street ?? place.district ?? label;
      } catch {}
      setEndpoint(field, { kind: "point", lat: pos.coords.latitude, lon: pos.coords.longitude, label });
    } catch {
      showAlert("Location error", "Could not get your current location.");
    } finally {
      setLocating(false);
    }
  };

  // Type a place name and search it as a free-form point.
  // Uses the yugo places proxy (Baato + OSM fallback, key server-side); falls back to the
  // on-device geocoder only if the proxy is unreachable.
  const searchAsPlace = async (field: Field, text: string) => {
    try {
      const results = await searchPlaces(text);
      const first = results[0];
      if (first) {
        let lat = first.lat;
        let lon = first.lon;
        // Baato suggestions have no coords — resolve the chosen one.
        if ((lat == null || lon == null) && first.placeId != null) {
          const resolved = await resolvePlace(first.placeId);
          lat = resolved?.lat ?? null;
          lon = resolved?.lon ?? null;
        }
        if (lat != null && lon != null) {
          setEndpoint(field, { kind: "point", lat, lon, label: first.name || text });
          return;
        }
      }
      // Fallback: on-device geocoder
      const geo = await Location.geocodeAsync(text);
      if (geo.length) {
        setEndpoint(field, { kind: "point", lat: geo[0].latitude, lon: geo[0].longitude, label: text });
        return;
      }
      showAlert("Not found", `Could not find "${text}" on the map.`);
    } catch {
      showAlert("Search failed", "Place search is unavailable right now.");
    }
  };

  const openMapPicker = (field: Field) => {
    setMapPickerField(field);
    const cur = field === "origin" ? origin : destination;
    const startPoint = cur && cur.kind === "point" ? { lat: cur.lat, lon: cur.lon } : null;
    setMapPoint(startPoint);
    setPickerCenter(startPoint);
    setPickerQuery("");
    setPickerResults([]);
  };

  // Search a place from inside the map picker and recenter the map on the pick.
  const onPickerQueryChange = (text: string) => {
    setPickerQuery(text);
    if (pickerDebounce.current) clearTimeout(pickerDebounce.current);
    if (text.trim().length < 2) {
      setPickerResults([]);
      return;
    }
    pickerDebounce.current = setTimeout(async () => {
      try {
        const results = await searchPlaces(text.trim());
        setPickerResults(results.slice(0, 6));
      } catch {
        setPickerResults([]);
      }
    }, 350);
  };

  const choosePickerResult = async (r: PlaceResult) => {
    let lat = r.lat;
    let lon = r.lon;
    if ((lat == null || lon == null) && r.placeId != null) {
      const resolved = await resolvePlace(r.placeId);
      lat = resolved?.lat ?? null;
      lon = resolved?.lon ?? null;
    }
    if (lat != null && lon != null) {
      setMapPoint({ lat, lon });
      setPickerCenter({ lat, lon });
      setPickerResults([]);
      setPickerQuery(r.name);
    }
  };

  const confirmMapPoint = async () => {
    if (!mapPickerField || !mapPoint) {
      setMapPickerField(null);
      return;
    }
    let label = "Selected point";
    try {
      const [place] = await Location.reverseGeocodeAsync({ latitude: mapPoint.lat, longitude: mapPoint.lon });
      if (place) label = place.name ?? place.street ?? place.district ?? label;
    } catch {}
    setEndpoint(mapPickerField, { kind: "point", lat: mapPoint.lat, lon: mapPoint.lon, label });
    setMapPickerField(null);
  };

  const buildRequest = (): JourneyRequest | null => {
    if (!origin || !destination) return null;
    const req: JourneyRequest = { preference };
    if (origin.kind === "stop") req.originStopId = origin.stop.stopId;
    else {
      req.originLat = origin.lat;
      req.originLon = origin.lon;
    }
    if (destination.kind === "stop") req.destinationStopId = destination.stop.stopId;
    else {
      req.destLat = destination.lat;
      req.destLon = destination.lon;
    }
    return req;
  };

  const handleSearch = async () => {
    const req = buildRequest();
    if (!req) {
      showAlert("Pick both ends", "Select an origin and a destination.");
      return;
    }
    try {
      const result = await planJourney.mutateAsync(req);
      setJourneys(result.journeys);
      setSelectedRank(result.journeys[0]?.rank ?? null);
    } catch (error) {
      showAlert("Journey planning failed", errorMessage(error));
    }
  };

  const styles = StyleSheet.create({
    fromToContainer: { marginBottom: 12, gap: 12 },
    swapButton: { position: "absolute", right: 12, top: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center", zIndex: 10 },
    fieldActions: { flexDirection: "row", gap: 16, marginTop: 4, marginBottom: 8 },
    fieldAction: { flexDirection: "row", alignItems: "center", gap: 4 },
    fieldActionText: { fontSize: 12, color: colors.primary, fontWeight: "600" },
    nearestChip: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, marginBottom: 12 },
    nearestChipText: { fontSize: 12, fontWeight: "600", color: colors.primary },
    popularStopsLabel: { fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 12 },
    popularStopsContainer: { flexDirection: "row", gap: 8, marginBottom: 16, flexWrap: "wrap" },
    stopPill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.primary, backgroundColor: "transparent" },
    placePill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primary },
    stopPillText: { fontSize: 12, fontWeight: "600", color: colors.foreground },
    placePillText: { fontSize: 12, fontWeight: "600", color: colors.background },
    prefRow: { flexDirection: "row", gap: 8, marginBottom: 16, flexWrap: "wrap" },
    prefPill: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
    prefPillActive: { borderColor: colors.primary, backgroundColor: colors.primary },
    prefText: { fontSize: 12, fontWeight: "600", color: colors.foreground },
    prefTextActive: { fontSize: 12, fontWeight: "600", color: colors.background },
    resultCard: { marginBottom: 16, borderLeftWidth: 3, borderLeftColor: colors.border },
    resultCardSelected: { borderLeftColor: colors.primary },
    mapContainer: { marginTop: 20, marginBottom: 4 },
    expandButton: { position: "absolute", top: 10, right: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.background, justifyContent: "center", alignItems: "center", elevation: 3, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
    modalRoot: { flex: 1, backgroundColor: colors.background },
    modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12 },
    modalTitle: { fontSize: 16, fontWeight: "700", color: colors.foreground },
    modalClose: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    mapHint: { fontSize: 11, color: colors.muted, marginTop: 6, marginBottom: 12, textAlign: "center" },
    resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    resultBadges: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" },
    badge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, fontSize: 10, fontWeight: "600", backgroundColor: colors.surface, color: colors.foreground },
    confidenceBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, fontSize: 10, fontWeight: "600", backgroundColor: colors.primary, color: colors.background },
    legRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
    legText: { fontSize: 13, color: colors.foreground, flex: 1 },
    legOperator: { fontSize: 11, color: colors.muted },
    legSubText: { fontSize: 12, color: colors.muted, flex: 1 },
    legEta: { fontSize: 12, color: colors.muted },
    emptyText: { fontSize: 14, color: colors.muted, textAlign: "center", marginTop: 24 },
    mapModal: { flex: 1, backgroundColor: colors.background },
    mapModalBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12 },
    mapModalAction: { minHeight: 44, minWidth: 60, justifyContent: "center" },
    mapModalTitle: { fontSize: 16, fontWeight: "700", color: colors.foreground },
    mapPin: { fontSize: 13, color: colors.muted, textAlign: "center", paddingBottom: 8 },
    pickerSearchWrap: { position: "absolute", top: 8, left: 12, right: 12 },
    pickerResults: { backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginTop: 6, overflow: "hidden" },
    pickerResultRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    pickerResultText: { flex: 1, fontSize: 14, color: colors.foreground },
    pickerResultSub: { fontSize: 12, color: colors.muted },
  });

  const legMinutes = (secs: number) => Math.max(1, Math.round(secs / 60));

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 16 }}>
        {/* Parent ScrollView already applies 16px horizontal padding. */}
        <AppHeader title="Plan your route" style={{ paddingHorizontal: 0 }} />

        <View style={styles.fromToContainer}>
          <View>
            <TextInput
              label="From"
              placeholder="Origin stop or place"
              value={fromText}
              onChangeText={(t) => handleTextChange("origin", t)}
              onFocus={() => setActiveField("origin")}
              icon="location-on"
            />
            <View style={styles.fieldActions}>
              <Pressable style={styles.fieldAction} onPress={() => fillCurrentLocation("origin")}>
                <MaterialIcons name="my-location" size={14} color={colors.primary} />
                <Text style={styles.fieldActionText}>{locating ? "Locating..." : "Current"}</Text>
              </Pressable>
              <Pressable style={styles.fieldAction} onPress={() => openMapPicker("origin")}>
                <MaterialIcons name="map" size={14} color={colors.primary} />
                <Text style={styles.fieldActionText}>Map</Text>
              </Pressable>
            </View>
          </View>

          <Pressable style={styles.swapButton} onPress={handleSwap}>
            <MaterialIcons name="swap-vert" size={20} color={colors.primary} />
          </Pressable>

          <View>
            <TextInput
              label="To"
              placeholder="Where are you going?"
              value={toText}
              onChangeText={(t) => handleTextChange("destination", t)}
              onFocus={() => setActiveField("destination")}
              icon="location-on"
            />
            <View style={styles.fieldActions}>
              <Pressable style={styles.fieldAction} onPress={() => fillCurrentLocation("destination")}>
                <MaterialIcons name="my-location" size={14} color={colors.primary} />
                <Text style={styles.fieldActionText}>Current</Text>
              </Pressable>
              <Pressable style={styles.fieldAction} onPress={() => openMapPicker("destination")}>
                <MaterialIcons name="map" size={14} color={colors.primary} />
                <Text style={styles.fieldActionText}>Map</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {nearestStop && (
          <Pressable
            style={styles.nearestChip}
            onPress={() => setEndpoint("origin", { kind: "stop", stop: nearestStop, label: nearestStop.name })}
          >
            <MaterialIcons name="near-me" size={14} color={colors.primary} />
            <Text style={styles.nearestChipText}>Nearest stop: {nearestStop.name}</Text>
          </Pressable>
        )}

        {!activeResolved && (
          <>
            <Text style={styles.popularStopsLabel}>{suggestionsLabel}</Text>
            <View style={styles.popularStopsContainer}>
              {stopsLoading && <Text style={styles.legSubText}>Loading stops...</Text>}
              {suggestions.map((stop) => (
                <Pressable key={stop.stopId} style={styles.stopPill} onPress={() => selectStop(stop)}>
                  <Text style={styles.stopPillText}>{stop.name}</Text>
                </Pressable>
              ))}
              {query.length > 2 && (
                <Pressable style={styles.placePill} onPress={() => searchAsPlace(activeField, query)}>
                  <Text style={styles.placePillText}>Search &quot;{query}&quot; as place</Text>
                </Pressable>
              )}
            </View>
          </>
        )}

        <View style={styles.prefRow}>
          {PREFERENCES.map((p) => {
            const active = preference === p.key;
            return (
              <Pressable
                key={p.key}
                style={[styles.prefPill, active && styles.prefPillActive]}
                onPress={() => setPreference(p.key)}
              >
                <Text style={active ? styles.prefTextActive : styles.prefText}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Button onPress={handleSearch} fullWidth disabled={!origin || !destination || planJourney.isPending}>
          {planJourney.isPending ? "Searching..." : "Search Routes"}
        </Button>

        {journeys && journeys.length === 0 && (
          <Text style={styles.emptyText}>No journeys found between these points.</Text>
        )}

        {journeys && journeys.length > 0 && (
          <View style={styles.mapContainer}>
            <Pressable onPress={() => setMapExpanded(true)} accessibilityRole="button" accessibilityLabel="Expand map">
              <JourneyMap journey={journeys.find((j) => j.rank === selectedRank) ?? journeys[0]} />
              <View style={styles.expandButton}>
                <MaterialIcons name="fullscreen" size={24} color={colors.foreground} />
              </View>
            </Pressable>
            <Text style={styles.mapHint}>
              Tap the map to expand · tap a route below to preview it · green pins are live buses
            </Text>
          </View>
        )}

        {(!journeys || journeys.length === 0) && (
          <View style={styles.mapContainer}>
            <NearbyStopsMap
              stops={stops}
              userCoords={userCoords}
              highlightStopId={nearestStop?.stopId}
              onSelectStop={(s) => {
                const field: Field = !origin ? "origin" : !destination ? "destination" : activeField;
                setEndpoint(field, { kind: "stop", stop: s, label: s.name });
              }}
            />
            <Text style={styles.mapHint}>Nearby stops · tap a pin to set origin or destination</Text>
          </View>
        )}

        <Modal
          visible={mapExpanded}
          animationType="slide"
          onRequestClose={() => setMapExpanded(false)}
        >
          <View style={[styles.modalRoot, { paddingTop: insets.top + 8 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Journey Map</Text>
              <Pressable
                style={styles.modalClose}
                onPress={() => setMapExpanded(false)}
                accessibilityRole="button"
                accessibilityLabel="Close map"
              >
                <MaterialIcons name="close" size={24} color={colors.foreground} />
              </Pressable>
            </View>
            {journeys && journeys.length > 0 && (
              <JourneyMap
                journey={journeys.find((j) => j.rank === selectedRank) ?? journeys[0]}
                height={windowHeight - insets.top - insets.bottom - 80}
                interactive
              />
            )}
          </View>
        </Modal>

        {journeys?.map((journey) => (
          <Card
            key={journey.rank}
            style={[
              styles.resultCard,
              (selectedRank ?? journeys[0]?.rank) === journey.rank && styles.resultCardSelected,
            ]}
            padding="lg"
            onPress={() => setSelectedRank(journey.rank)}
          >
            <View style={styles.resultHeader}>
              <View style={styles.resultBadges}>
                <Text style={styles.badge}>{Math.round(journey.totalTimeSeconds / 60)} min</Text>
                <Text style={styles.badge}>NPR {journey.totalFareNpr}</Text>
                <Text style={styles.badge}>
                  {journey.numTransfers === 0
                    ? "Direct"
                    : `${journey.numTransfers} transfer${journey.numTransfers > 1 ? "s" : ""}`}
                </Text>
                {journey.totalWalkMeters > 0 && (
                  <Text style={styles.badge}>{Math.round(journey.totalWalkMeters)}m walk</Text>
                )}
                <Text style={styles.confidenceBadge}>{estimateSource(journey.confidence)}</Text>
              </View>
            </View>
            {journey.legs.map((leg, index) =>
              leg.type === "RIDE" ? (
                <View key={index} style={styles.legRow}>
                  <MaterialIcons name="directions-bus" size={16} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.legText}>
                      {leg.routeName}
                      {leg.operatorName ? (
                        <Text style={styles.legOperator}> · {leg.operatorName}</Text>
                      ) : null}
                    </Text>
                    <Text style={styles.legSubText}>
                      {leg.boardStopName} → {leg.alightStopName}
                    </Text>
                  </View>
                  <Text style={styles.legEta}>{legMinutes(leg.etaSeconds)} min</Text>
                </View>
              ) : (
                <View key={index} style={styles.legRow}>
                  <MaterialIcons
                    name={leg.type === "WALK" ? "directions-walk" : "transfer-within-a-station"}
                    size={16}
                    color={colors.muted}
                  />
                  <Text style={styles.legSubText}>
                    {leg.type === "WALK"
                      ? `Walk ${leg.walkMeters ? Math.round(leg.walkMeters) + "m" : ""} · ${legMinutes(leg.walkSeconds || leg.etaSeconds)} min`
                      : `Transfer · ${legMinutes(leg.waitSeconds || leg.etaSeconds)} min`}
                  </Text>
                </View>
              )
            )}
          </Card>
        ))}
      </ScrollView>

      <Modal visible={mapPickerField !== null} animationType="slide" onRequestClose={() => setMapPickerField(null)}>
        <View style={styles.mapModal}>
          <View style={[styles.mapModalBar, { paddingTop: insets.top + 12 }]}>
            <Pressable
              onPress={() => setMapPickerField(null)}
              hitSlop={12}
              style={styles.mapModalAction}
              accessibilityRole="button"
            >
              <Text style={{ color: colors.muted, fontSize: 15 }}>Cancel</Text>
            </Pressable>
            <Text style={styles.mapModalTitle}>Tap to set {mapPickerField}</Text>
            <Pressable
              onPress={confirmMapPoint}
              disabled={!mapPoint}
              hitSlop={12}
              style={styles.mapModalAction}
              accessibilityRole="button"
            >
              <Text style={{ color: mapPoint ? colors.primary : colors.muted, fontSize: 15, fontWeight: "700" }}>
                Done
              </Text>
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            <PointPickerMap
              initialRegion={KATHMANDU}
              point={mapPoint}
              centerOn={pickerCenter}
              onPick={(p) => {
                setMapPoint(p);
                setPickerResults([]);
              }}
            />
            <View style={styles.pickerSearchWrap}>
              <TextInput
                placeholder="Search a place on the map"
                value={pickerQuery}
                onChangeText={onPickerQueryChange}
                icon="search"
              />
              {pickerResults.length > 0 && (
                <View style={styles.pickerResults}>
                  {pickerResults.map((r, idx) => (
                    <Pressable
                      key={r.placeId ?? idx}
                      style={styles.pickerResultRow}
                      onPress={() => choosePickerResult(r)}
                    >
                      <MaterialIcons name="place" size={16} color={colors.muted} />
                      <Text style={styles.pickerResultText} numberOfLines={1}>
                        {r.name}
                        {r.address ? <Text style={styles.pickerResultSub}> · {r.address}</Text> : null}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>
          <Text style={styles.mapPin}>
            {mapPoint ? "Point selected — tap Done" : "Search above, or tap the map to drop a pin"}
          </Text>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
