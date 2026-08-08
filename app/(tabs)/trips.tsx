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
import { AppHeader } from "@/components/app-header";
import { ScreenContainer } from "@/components/screen-container";
import { TripRow } from "@/components/trip-row";
import { ErrorState } from "@/components/error-state";
import { useColors } from "@/hooks/use-colors";
import { useTrips } from "@/hooks/queries/use-trips";
import type { TripResponse, TripStatus } from "@/lib/api/types";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";

const PAGE_SIZE = 20;

function tripFare(trip: TripResponse): number | null {
  return trip.discountedFare ?? trip.baseFare;
}

type FilterType = "all" | "completed" | "ongoing";

const FILTER_STATUS: Record<FilterType, TripStatus | undefined> = {
  all: undefined,
  completed: "COMPLETED",
  ongoing: "STARTED",
};

export default function TripsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [page, setPage] = useState(0);
  const [trips, setTrips] = useState<TripResponse[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, isFetching, refetch } = useTrips({
    page,
    size: PAGE_SIZE,
    status: FILTER_STATUS[filterType],
  });

  useEffect(() => {
    setPage(0);
  }, [filterType]);

  useEffect(() => {
    if (!data) return;
    setTrips((prev) => (page === 0 ? data.content : [...prev, ...data.content]));
  }, [data, page]);

  const hasMore = data ? !data.last : false;

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;

  const onRefresh = async () => {
    setRefreshing(true);
    if (page === 0) await refetch();
    else setPage(0);
    setRefreshing(false);
  };

  const styles = StyleSheet.create({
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
    listCard: {
      marginHorizontal: horizontalPadding,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tripDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    loadMoreButton: {
      marginHorizontal: horizontalPadding,
      marginTop: 12,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    loadMoreText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.primary,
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

  const totalTrips = data?.totalElements ?? trips.length;
  const totalSpent = trips.reduce((sum, t) => sum + Number(tripFare(t) ?? 0), 0);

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
        <AppHeader title="My Trips" subtitle="Your travel history" />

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
              {trips.length > 0 ? (totalSpent / trips.length).toFixed(0) : 0}
            </Text>
            <Text style={styles.statLabel}>Avg Fare</Text>
          </View>
        </View>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          {(["all", "completed", "ongoing"] as const).map((type) => (
            <Pressable
              key={type}
              style={[styles.filterButton, filterType === type && styles.filterButtonActive]}
              onPress={() => setFilterType(type)}
              hitSlop={{ top: 8, bottom: 8 }}
              accessibilityRole="button"
            >
              <Text
                style={[styles.filterButtonText, filterType === type && styles.filterButtonTextActive]}
              >
                {type === "all" ? "All" : type === "completed" ? "Completed" : "Ongoing"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Trips List */}
        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : isError && trips.length === 0 ? (
          <ErrorState message="Could not load your trips." onRetry={() => void refetch()} />
        ) : trips.length > 0 ? (
          <>
            <View style={styles.listCard}>
              {trips.map((trip, i) => (
                <View key={trip.tripId}>
                  <TripRow trip={trip} onPress={() => router.push(`/trip/${trip.tripId}` as Href)} />
                  {i < trips.length - 1 && <View style={styles.tripDivider} />}
                </View>
              ))}
            </View>
            {hasMore && (
              <Pressable
                style={styles.loadMoreButton}
                onPress={() => setPage((p) => p + 1)}
                disabled={isFetching}
                accessibilityRole="button"
              >
                {isFetching ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.loadMoreText}>Load more</Text>
                )}
              </Pressable>
            )}
          </>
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
