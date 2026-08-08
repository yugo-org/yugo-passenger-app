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
import { useRouter, type Href } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { TripRow } from "@/components/trip-row";
import { ErrorState } from "@/components/error-state";
import { LowBalanceWarning } from "@/components/low-balance-warning";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useWalletBalance } from "@/hooks/queries/use-wallet";
import { useActiveTrip, useTrips } from "@/hooks/queries/use-trips";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";

function elapsedLabel(startedAt: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(startedAt).getTime()) / 60_000));
  if (minutes < 1) return "just started";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const walletQuery = useWalletBalance();
  const tripsQuery = useTrips();
  const { activeTrip } = useActiveTrip({ poll: true });
  const { width } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);
  const [, forceTick] = useState(0);

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;

  useEffect(() => {
    if (!activeTrip) return;
    const timer = setInterval(() => forceTick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, [activeTrip]);

  if (!user) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([walletQuery.refetch(), tripsQuery.refetch()]);
    setRefreshing(false);
  };

  const allTrips = tripsQuery.data?.content ?? [];
  const recentTrips = allTrips.slice(0, 6);
  const hasMoreTrips = allTrips.length > recentTrips.length;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      marginBottom: 20,
      marginTop: 16,
      paddingHorizontal: horizontalPadding,
    },
    greeting: {
      fontSize: isSmallScreen ? 20 : 24,
      fontWeight: "700",
      color: colors.foreground,
    },
    subGreeting: {
      fontSize: isSmallScreen ? 11 : 12,
      color: colors.muted,
      marginTop: 4,
    },
    activeTripCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 20,
      marginHorizontal: horizontalPadding,
      padding: 14,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    liveDotWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: `${colors.primary}1A`,
      alignItems: "center",
      justifyContent: "center",
    },
    liveDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.primary,
    },
    activeTripInfo: { flex: 1 },
    activeTripTitle: { fontSize: 13, fontWeight: "700", color: colors.foreground },
    activeTripMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    liveBadge: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 0.5,
    },
    walletCard: {
      borderRadius: isSmallScreen ? 14 : 16,
      padding: isSmallScreen ? 16 : 20,
      marginBottom: 20,
      marginHorizontal: horizontalPadding,
      overflow: "hidden",
    },
    walletCardContent: {
      zIndex: 1,
    },
    walletLabel: {
      fontSize: isSmallScreen ? 11 : 12,
      fontWeight: "600",
      color: colors.background,
      opacity: 0.8,
      marginBottom: 8,
    },
    walletBalance: {
      fontSize: isSmallScreen ? 28 : 36,
      fontWeight: "700",
      color: colors.background,
      marginBottom: 12,
    },
    walletButtons: {
      flexDirection: isSmallScreen ? "column" : "row",
      gap: isSmallScreen ? 8 : 12,
    },
    topUpButton: {
      backgroundColor: colors.background,
      paddingVertical: isSmallScreen ? 8 : 10,
      paddingHorizontal: isSmallScreen ? 12 : 16,
      borderRadius: 10,
      flex: 1,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    topUpButtonText: {
      color: colors.primary,
      fontWeight: "600",
      fontSize: isSmallScreen ? 11 : 12,
    },
    transactionLink: {
      color: colors.background,
      fontWeight: "600",
      fontSize: isSmallScreen ? 11 : 12,
      opacity: 0.8,
    },
    sectionTitleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
      marginTop: 8,
      paddingHorizontal: horizontalPadding,
    },
    sectionTitle: {
      fontSize: isSmallScreen ? 14 : 16,
      fontWeight: "700",
      color: colors.foreground,
    },
    seeAllText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.primary,
    },
    recentTripsContainer: {
      marginBottom: 20,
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
    quickActionsGrid: {
      flexDirection: "row",
      gap: isSmallScreen ? 8 : 12,
      marginBottom: 28,
      marginHorizontal: horizontalPadding,
    },
    quickActionButton: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: isSmallScreen ? 10 : 12,
      paddingVertical: isSmallScreen ? 12 : 16,
      paddingHorizontal: 4,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    quickActionLabel: {
      fontSize: isSmallScreen ? 10 : 11,
      fontWeight: "600",
      color: colors.foreground,
      marginTop: isSmallScreen ? 6 : 8,
      textAlign: "center",
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 32,
      paddingHorizontal: horizontalPadding,
    },
    emptyTitle: {
      fontSize: isSmallScreen ? 14 : 16,
      fontWeight: "600",
      color: colors.foreground,
      marginTop: 12,
      marginBottom: 4,
    },
    emptyHint: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      textAlign: "center",
    },
    walletRetry: {
      color: colors.background,
      fontWeight: "700",
      fontSize: isSmallScreen ? 11 : 12,
      textDecorationLine: "underline",
      marginBottom: 12,
    },
    lowBalance: {
      marginHorizontal: horizontalPadding,
      marginBottom: 20,
    },
  });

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
          <Text style={styles.greeting}>Namaste, {user.fullName.split(" ")[0]}</Text>
          <Text style={styles.subGreeting}>Ready to ride?</Text>
        </View>

        {/* Active Trip */}
        {activeTrip && (
          <Pressable
            style={styles.activeTripCard}
            onPress={() => router.push(`/trip/${activeTrip.tripId}` as Href)}
            accessibilityRole="button"
          >
            <View style={styles.liveDotWrap}>
              <View style={styles.liveDot} />
            </View>
            <View style={styles.activeTripInfo}>
              <Text style={styles.activeTripTitle}>Trip in progress</Text>
              <Text style={styles.activeTripMeta}>
                Started {elapsedLabel(activeTrip.startedAt)} ago · Tap to track live
              </Text>
            </View>
            <Text style={styles.liveBadge}>LIVE</Text>
          </Pressable>
        )}

        {/* Wallet Card */}
        <LinearGradient
          colors={[colors.primary, colors.primaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.walletCard}
        >
          <View style={styles.walletCardContent}>
            <Text style={styles.walletLabel}>Yugo Wallet</Text>
            <Text style={styles.walletBalance}>
              {walletQuery.data ? `NPR ${Number(walletQuery.data.balance).toFixed(2)}` : "—"}
            </Text>
            {walletQuery.isError && (
              <Pressable onPress={() => void walletQuery.refetch()} hitSlop={8} accessibilityRole="button">
                <Text style={styles.walletRetry}>Balance unavailable · Retry</Text>
              </Pressable>
            )}
            <View style={styles.walletButtons}>
              <Pressable
                style={styles.topUpButton}
                onPress={() => router.push("./wallet")}
                accessibilityRole="button"
              >
                <Text style={styles.topUpButtonText}>Top Up</Text>
              </Pressable>
              <Pressable
                style={{ justifyContent: "center", minHeight: 44 }}
                onPress={() => router.push("./wallet")}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.transactionLink}>Transaction History</Text>
              </Pressable>
            </View>
          </View>
        </LinearGradient>

        <LowBalanceWarning wallet={walletQuery.data} style={styles.lowBalance} />

        {/* Quick Actions */}
        <View style={styles.quickActionsGrid}>
          <Pressable
            style={styles.quickActionButton}
            accessibilityRole="button"
            onPress={() => router.push("./route")}
          >
            <MaterialIcons name="route" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Plan Journey</Text>
          </Pressable>
          <Pressable
            style={styles.quickActionButton}
            accessibilityRole="button"
            onPress={() => router.push("./tap")}
          >
            <MaterialIcons name="cell-tower" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Tap to Ride</Text>
          </Pressable>
          <Pressable
            style={styles.quickActionButton}
            accessibilityRole="button"
            onPress={() => router.push("/live-buses" as Href)}
          >
            <MaterialIcons name="directions-bus" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Live Buses</Text>
          </Pressable>
          <Pressable
            style={styles.quickActionButton}
            accessibilityRole="button"
            onPress={() => router.push("/tickets" as Href)}
          >
            <MaterialIcons name="confirmation-number" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Travel Ticket</Text>
          </Pressable>
        </View>

        {/* Recent Trips */}
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionTitle}>Recent Trips</Text>
          {hasMoreTrips && (
            <Pressable onPress={() => router.push("./trips")} hitSlop={8} accessibilityRole="button">
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          )}
        </View>
        <View style={styles.recentTripsContainer}>
          {tripsQuery.isLoading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : tripsQuery.isError ? (
            <ErrorState message="Could not load your trips." onRetry={() => void tripsQuery.refetch()} />
          ) : recentTrips.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="directions-bus" size={40} color={colors.muted} />
              <Text style={styles.emptyTitle}>No trips yet</Text>
              <Text style={styles.emptyHint}>Tap in on any Yugo bus to start your first trip</Text>
            </View>
          ) : (
            recentTrips.map((trip, i) => (
              <View key={trip.tripId}>
                <TripRow trip={trip} onPress={() => router.push(`/trip/${trip.tripId}` as Href)} />
                {i < recentTrips.length - 1 && <View style={styles.tripDivider} />}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
