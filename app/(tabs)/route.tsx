import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { View, Text, ScrollView, Pressable, StyleSheet, Alert } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { TextInput } from "@/components/ui/text-input";
import { Card } from "@/components/ui/card";
import { useStops } from "@/hooks/queries/use-routes";
import { JourneyMap } from "@/components/journey-map";
import { usePlanJourney } from "@/hooks/queries/use-journey";
import { ApiError } from "@/lib/api/client";
import type { Journey, Stop } from "@/lib/api/types";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}

export default function RouteScreen() {
  const colors = useColors();
  const { data: stopsPage, isLoading: stopsLoading } = useStops();
  const planJourney = usePlanJourney();

  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [originStop, setOriginStop] = useState<Stop | null>(null);
  const [destinationStop, setDestinationStop] = useState<Stop | null>(null);
  const [journeys, setJourneys] = useState<Journey[] | null>(null);
  const [selectedRank, setSelectedRank] = useState<number | null>(null);

  const stops = stopsPage?.content ?? [];
  const popularStops = stops.slice(0, 4);

  // Suggestions for whichever field is being typed into and not yet resolved.
  const query = !originStop && fromText ? fromText : !destinationStop && toText ? toText : "";
  const suggestions = query
    ? stops
        .filter((stop) => stop.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 6)
    : popularStops;
  const suggestionsLabel = query ? "Matching Stops" : "Popular Stops";

  const selectStop = (stop: Stop) => {
    if (!originStop) {
      setOriginStop(stop);
      setFromText(stop.name);
    } else {
      setDestinationStop(stop);
      setToText(stop.name);
    }
  };

  const handleFromChange = (text: string) => {
    setFromText(text);
    setOriginStop(null);
    setJourneys(null);
    setSelectedRank(null);
  };

  const handleToChange = (text: string) => {
    setToText(text);
    setDestinationStop(null);
    setJourneys(null);
    setSelectedRank(null);
  };

  const handleSwap = () => {
    setFromText(toText);
    setToText(fromText);
    setOriginStop(destinationStop);
    setDestinationStop(originStop);
  };

  const handleSearch = async () => {
    if (!originStop || !destinationStop) {
      Alert.alert("Pick stops", "Select both an origin and a destination stop.");
      return;
    }
    try {
      const result = await planJourney.mutateAsync({
        originStopId: originStop.stopId,
        destinationStopId: destinationStop.stopId,
      });
      setJourneys(result.journeys);
      setSelectedRank(result.journeys[0]?.rank ?? null);
    } catch (error) {
      Alert.alert("Journey planning failed", errorMessage(error));
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
    header: { flexDirection: "row", alignItems: "center", marginBottom: 24, marginTop: 16 },
    headerTitle: { fontSize: 18, fontWeight: "700", color: colors.foreground, flex: 1, textAlign: "center" },
    fromToContainer: { marginBottom: 24, gap: 12 },
    swapButton: { position: "absolute", right: 12, top: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center", zIndex: 10 },
    popularStopsLabel: { fontSize: 14, fontWeight: "700", color: colors.foreground, marginBottom: 12 },
    popularStopsContainer: { flexDirection: "row", gap: 8, marginBottom: 24, flexWrap: "wrap" },
    stopPill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.primary, backgroundColor: "transparent" },
    stopPillText: { fontSize: 12, fontWeight: "600", color: colors.foreground },
    resultCard: { marginBottom: 16, borderLeftWidth: 3, borderLeftColor: colors.border },
    resultCardSelected: { borderLeftColor: colors.primary },
    mapContainer: { marginTop: 20, marginBottom: 4 },
    mapHint: { fontSize: 11, color: colors.muted, marginTop: 6, marginBottom: 12, textAlign: "center" },
    resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    resultBadges: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" },
    badge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, fontSize: 10, fontWeight: "600", backgroundColor: colors.surface, color: colors.foreground },
    confidenceBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, fontSize: 10, fontWeight: "600", backgroundColor: colors.primary, color: colors.background },
    legRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
    legText: { fontSize: 13, color: colors.foreground, flex: 1 },
    legSubText: { fontSize: 12, color: colors.muted, flex: 1 },
    legEta: { fontSize: 12, color: colors.muted },
    emptyText: { fontSize: 14, color: colors.muted, textAlign: "center", marginTop: 24 },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Plan Your Route</Text>
        </View>

        <View style={styles.fromToContainer}>
          <TextInput label="From" placeholder="Origin stop" value={fromText} onChangeText={handleFromChange} icon="location-on" />
          <Pressable style={styles.swapButton} onPress={handleSwap}>
            <MaterialIcons name="swap-vert" size={20} color={colors.primary} />
          </Pressable>
          <TextInput label="To" placeholder="Where are you going?" value={toText} onChangeText={handleToChange} icon="location-on" />
        </View>

        {(!originStop || !destinationStop) && (
          <>
            <Text style={styles.popularStopsLabel}>{suggestionsLabel}</Text>
            <View style={styles.popularStopsContainer}>
              {stopsLoading && <Text style={styles.legSubText}>Loading stops...</Text>}
              {!stopsLoading && suggestions.length === 0 && (
                <Text style={styles.legSubText}>No stops found</Text>
              )}
              {suggestions.map((stop) => (
                <Pressable key={stop.stopId} style={styles.stopPill} onPress={() => selectStop(stop)}>
                  <Text style={styles.stopPillText}>{stop.name}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Button
          onPress={handleSearch}
          fullWidth
          disabled={!originStop || !destinationStop || planJourney.isPending}
        >
          {planJourney.isPending ? "Searching..." : "Search Routes"}
        </Button>

        {journeys && journeys.length === 0 && (
          <Text style={styles.emptyText}>No journeys found between these stops.</Text>
        )}

        {journeys && journeys.length > 0 && (
          <View style={styles.mapContainer}>
            <JourneyMap journey={journeys.find((j) => j.rank === selectedRank) ?? journeys[0]} />
            <Text style={styles.mapHint}>
              Tap a route below to preview it on the map · green pins are live buses
            </Text>
          </View>
        )}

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
                <Text style={styles.confidenceBadge}>{journey.confidence}</Text>
              </View>
            </View>
            {journey.legs.map((leg, index) =>
              leg.type === "RIDE" ? (
                <View key={index} style={styles.legRow}>
                  <MaterialIcons name="directions-bus" size={16} color={colors.primary} />
                  <Text style={styles.legText}>
                    {leg.routeName}: {leg.boardStopName} → {leg.alightStopName}
                  </Text>
                  <Text style={styles.legEta}>{Math.round(leg.etaSeconds / 60)} min</Text>
                </View>
              ) : (
                <View key={index} style={styles.legRow}>
                  <MaterialIcons
                    name={leg.type === "WALK" ? "directions-walk" : "transfer-within-a-station"}
                    size={16}
                    color={colors.muted}
                  />
                  <Text style={styles.legSubText}>
                    {leg.type === "WALK" ? "Walk" : "Transfer"} · {Math.round(leg.etaSeconds / 60)} min
                  </Text>
                </View>
              )
            )}
          </Card>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}
