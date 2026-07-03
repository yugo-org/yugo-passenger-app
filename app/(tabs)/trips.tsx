import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useTrips } from "@/hooks/queries/use-trips";
import type { TripResponse } from "@/lib/api/types";
import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";

function tripFare(trip: TripResponse): number | null {
  return trip.discountedFare ?? trip.baseFare;
}

export default function TripsScreen() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { data, isLoading, refetch } = useTrips();
  const [filterType, setFilterType] = useState<"all" | "completed" | "ongoing">("all");
  const [refreshing, setRefreshing] = useState(false);

  const isSmallScreen = width < 480;
  const isMediumScreen = width < 768;
  const horizontalPadding = isSmallScreen ? 16 : 24;

  const trips = data?.content ?? [];

  const filteredTrips = trips.filter((trip) => {
    if (filterType === "completed") return trip.status === "COMPLETED";
    if (filterType === "ongoing") return trip.status === "STARTED";
    return true;
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: horizontalPadding,
      paddingTop: 12,
      paddingBottom: 16,
      marginBottom: 8,
    },
    headerTitle: {
      fontSize: isSmallScreen ? 24 : 28,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 4,
    },
    headerSubtitle: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
    },
    filterContainer: {
      flexDirection: "row",
      paddingHorizontal: horizontalPadding,
      marginBottom: 16,
      gap: 8,
    },
    filterButton: {
      paddingVertical: 8,
      paddingHorizontal: isSmallScreen ? 12 : 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      justifyContent: "center",
    },
    filterButtonActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterButtonText: {
      fontSize: isSmallScreen ? 11 : 12,
      fontWeight: "600",
      color: colors.foreground,
    },
    filterButtonTextActive: {
      color: colors.background,
    },
    tripsContainer: {
      paddingHorizontal: horizontalPadding,
      paddingBottom: 24,
    },
    tripCard: {
      backgroundColor: colors.surface,
      borderRadius: isSmallScreen ? 10 : 12,
      padding: isSmallScreen ? 12 : 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: isMediumScreen ? "column" : "row",
      alignItems: isMediumScreen ? "flex-start" : "center",
    },
    tripIconContainer: {
      width: isSmallScreen ? 36 : 40,
      height: isSmallScreen ? 36 : 40,
      borderRadius: isSmallScreen ? 8 : 10,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: isMediumScreen ? 0 : 12,
      marginBottom: isMediumScreen ? 8 : 0,
    },
    tripContent: {
      flex: 1,
    },
    tripRoute: {
      fontSize: isSmallScreen ? 12 : 13,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 2,
    },
    tripDetails: {
      flexDirection: "row",
      gap: 12,
      marginTop: 4,
    },
    tripDate: {
      fontSize: isSmallScreen ? 10 : 11,
      color: colors.muted,
    },
    tripStatus: {
      fontSize: isSmallScreen ? 10 : 11,
      color: colors.success,
      fontWeight: "500",
    },
    tripFareContainer: {
      alignItems: "flex-end",
    },
    tripFare: {
      fontSize: isSmallScreen ? 13 : 14,
      fontWeight: "700",
      color: colors.foreground,
    },
    tripFareLabel: {
      fontSize: isSmallScreen ? 9 : 10,
      color: colors.muted,
      marginTop: 2,
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 48,
      paddingHorizontal: horizontalPadding,
    },
    loadingState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 48,
    },
    emptyIcon: {
      marginBottom: 12,
    },
    emptyText: {
      fontSize: isSmallScreen ? 14 : 16,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 4,
    },
    emptySubtext: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      textAlign: "center",
    },
    statsContainer: {
      flexDirection: "row",
      paddingHorizontal: horizontalPadding,
      marginBottom: 16,
      gap: 8,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: isSmallScreen ? 10 : 12,
      padding: isSmallScreen ? 10 : 12,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
    },
    statValue: {
      fontSize: isSmallScreen ? 16 : 18,
      fontWeight: "700",
      color: colors.primary,
      marginBottom: 2,
    },
    statLabel: {
      fontSize: isSmallScreen ? 10 : 11,
      color: colors.muted,
      textAlign: "center",
    },
  });

  const totalTrips = filteredTrips.length;
  const totalSpent = filteredTrips.reduce((sum, t) => sum + Number(tripFare(t) ?? 0), 0);

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Trips</Text>
          <Text style={styles.headerSubtitle}>View your travel history</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{totalTrips}</Text>
            <Text style={styles.statLabel}>Total Trips</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>NPR {totalSpent.toFixed(0)}</Text>
            <Text style={styles.statLabel}>Total Spent</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {totalTrips > 0 ? (totalSpent / totalTrips).toFixed(0) : 0}
            </Text>
            <Text style={styles.statLabel}>Avg Fare</Text>
          </View>
        </View>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <Pressable
            style={[styles.filterButton, filterType === "all" && styles.filterButtonActive]}
            onPress={() => setFilterType("all")}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.filterButtonText,
                filterType === "all" && styles.filterButtonTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>
          <Pressable
            style={[styles.filterButton, filterType === "completed" && styles.filterButtonActive]}
            onPress={() => setFilterType("completed")}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.filterButtonText,
                filterType === "completed" && styles.filterButtonTextActive,
              ]}
            >
              Completed
            </Text>
          </Pressable>
          <Pressable
            style={[styles.filterButton, filterType === "ongoing" && styles.filterButtonActive]}
            onPress={() => setFilterType("ongoing")}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.filterButtonText,
                filterType === "ongoing" && styles.filterButtonTextActive,
              ]}
            >
              Ongoing
            </Text>
          </Pressable>
        </View>

        {/* Trips List */}
        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : filteredTrips.length > 0 ? (
          <View style={styles.tripsContainer}>
            {filteredTrips.map((trip) => {
              const started = new Date(trip.startedAt);
              const fare = tripFare(trip);
              return (
                <View key={trip.tripId} style={styles.tripCard}>
                  <View style={styles.tripIconContainer}>
                    <MaterialIcons
                      name="directions-bus"
                      size={isSmallScreen ? 18 : 20}
                      color={colors.background}
                    />
                  </View>
                  <View style={styles.tripContent}>
                    <Text style={styles.tripRoute} numberOfLines={1} ellipsizeMode="tail">
                      {started.toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                    <View style={styles.tripDetails}>
                      <Text style={styles.tripDate}>
                        {started.toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                      <Text style={styles.tripStatus}>
                        {trip.status.charAt(0) + trip.status.slice(1).toLowerCase()}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tripFareContainer}>
                    <Text style={styles.tripFare}>
                      {fare !== null ? `NPR ${Number(fare).toFixed(2)}` : "—"}
                    </Text>
                    <Text style={styles.tripFareLabel}>Fare</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <MaterialIcons name="directions-bus" size={48} color={colors.muted} />
            </View>
            <Text style={styles.emptyText}>No trips yet</Text>
            <Text style={styles.emptySubtext}>
              Start your first journey to see your trip history here
            </Text>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
