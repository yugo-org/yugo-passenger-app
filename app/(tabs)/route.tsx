import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { MOCK_POPULAR_STOPS, MOCK_ROUTE_RESULTS } from "@/constants/mock-data";
import { useState } from "react";
import { TextInput } from "@/components/ui/text-input";
import { Card } from "@/components/ui/card";

export default function RouteScreen() {
  const colors = useColors();
  const router = useRouter();
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [showResults, setShowResults] = useState(false);

  const handleSwap = () => {
    const temp = fromLocation;
    setFromLocation(toLocation);
    setToLocation(temp);
  };

  const handleSearch = () => {
    if (fromLocation && toLocation) {
      setShowResults(true);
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
    resultCard: { marginBottom: 16, borderLeftWidth: 3, borderLeftColor: colors.primary },
    resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    resultBadges: { flexDirection: "row", gap: 8, alignItems: "center" },
    badge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, fontSize: 10, fontWeight: "600", backgroundColor: colors.surface, color: colors.foreground },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Plan Your Route</Text>
        </View>

        <View style={styles.fromToContainer}>
          <TextInput label="From" placeholder="Current location or stop" value={fromLocation} onChangeText={setFromLocation} icon="location-on" />
          <Pressable style={styles.swapButton} onPress={handleSwap}>
            <MaterialIcons name="swap-vert" size={20} color={colors.primary} />
          </Pressable>
          <TextInput label="To" placeholder="Where are you going?" value={toLocation} onChangeText={setToLocation} icon="location-on" />
        </View>

        {!showResults && (
          <>
            <Text style={styles.popularStopsLabel}>Popular Stops</Text>
            <View style={styles.popularStopsContainer}>
              {MOCK_POPULAR_STOPS.map((stop: any) => (
                <Pressable key={stop.id} style={styles.stopPill} onPress={() => { setFromLocation(stop.name); handleSearch(); }}>
                  <Text style={styles.stopPillText}>{stop.name}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {!showResults && <Button onPress={handleSearch} fullWidth>Search Routes</Button>}

        {showResults && MOCK_ROUTE_RESULTS.map((route: any) => (
          <Card key={route.id} style={styles.resultCard} padding="lg">
            <View style={styles.resultHeader}>
              <View style={styles.resultBadges}>
                <Text style={styles.badge}>{route.busCount} buses</Text>
                <Text style={styles.badge}>{route.totalTime} min</Text>
                <Text style={styles.badge}>NPR {route.totalFare}</Text>
              </View>
            </View>
            <Button onPress={() => router.back()} fullWidth>Select Route</Button>
          </Card>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}
