import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useWalletBalance } from "@/hooks/queries/use-wallet";
import { useTrips } from "@/hooks/queries/use-trips";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";

function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const walletQuery = useWalletBalance();
  const tripsQuery = useTrips();
  const { width } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);

  const isSmallScreen = width < 480;
  const isMediumScreen = width < 768;

  if (!user) {
    return (
      <ScreenContainer>
        <Text style={{ color: colors.foreground }}>Loading...</Text>
      </ScreenContainer>
    );
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([walletQuery.refetch(), tripsQuery.refetch()]);
    setRefreshing(false);
  };

  const recentTrips = tripsQuery.data?.content.slice(0, 2) ?? [];

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: isSmallScreen ? 16 : 24,
      marginTop: 8,
      paddingHorizontal: isSmallScreen ? 12 : 0,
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
    profileButton: {
      width: isSmallScreen ? 40 : 44,
      height: isSmallScreen ? 40 : 44,
      borderRadius: isSmallScreen ? 20 : 22,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    profileInitials: {
      fontSize: isSmallScreen ? 14 : 16,
      fontWeight: "700",
      color: colors.background,
    },
    walletCard: {
      borderRadius: isSmallScreen ? 14 : 16,
      padding: isSmallScreen ? 16 : 20,
      marginBottom: isSmallScreen ? 16 : 24,
      marginHorizontal: isSmallScreen ? 12 : 0,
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
      alignItems: "center",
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
    sectionTitle: {
      fontSize: isSmallScreen ? 14 : 16,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 12,
      marginTop: 8,
      paddingHorizontal: isSmallScreen ? 12 : 0,
    },
    recentTripsContainer: {
      gap: 8,
      marginBottom: 24,
      paddingHorizontal: isSmallScreen ? 12 : 0,
    },
    tripCard: {
      backgroundColor: colors.surface,
      borderRadius: isSmallScreen ? 10 : 12,
      padding: isSmallScreen ? 10 : 12,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: isMediumScreen ? "column" : "row",
      alignItems: isMediumScreen ? "flex-start" : "center",
    },
    tripIcon: {
      width: isSmallScreen ? 36 : 40,
      height: isSmallScreen ? 36 : 40,
      borderRadius: isSmallScreen ? 8 : 8,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: isMediumScreen ? 0 : 12,
      marginBottom: isMediumScreen ? 8 : 0,
    },
    tripInfo: {
      flex: 1,
    },
    tripRoute: {
      fontSize: isSmallScreen ? 11 : 12,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 2,
    },
    tripDate: {
      fontSize: isSmallScreen ? 9 : 10,
      color: colors.muted,
    },
    tripFare: {
      fontSize: isSmallScreen ? 11 : 12,
      fontWeight: "700",
      color: colors.foreground,
    },
    quickActionsGrid: {
      flexDirection: "row",
      gap: isSmallScreen ? 8 : 12,
      marginBottom: 24,
      marginHorizontal: isSmallScreen ? 12 : 0,
      flexWrap: "wrap",
    },
    quickActionButton: {
      flex: isSmallScreen ? 0.47 : 0.48,
      backgroundColor: colors.surface,
      borderRadius: isSmallScreen ? 10 : 12,
      padding: isSmallScreen ? 12 : 16,
      alignItems: "center",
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
          <View>
            <Text style={styles.greeting}>Hello, {user.fullName.split(" ")[0]}</Text>
            <Text style={styles.subGreeting}>Ready to ride?</Text>
          </View>
          <Pressable
            style={styles.profileButton}
            onPress={() => router.push("./profile")}
          >
            <Text style={styles.profileInitials}>{getInitials(user.fullName)}</Text>
          </Pressable>
        </View>

        {/* Wallet Card */}
        <LinearGradient
          colors={[colors.primary, colors.muted]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.walletCard}
        >
          <View style={styles.walletCardContent}>
            <Text style={styles.walletLabel}>Yugo Wallet</Text>
            <Text style={styles.walletBalance}>
              {walletQuery.data ? `NPR ${Number(walletQuery.data.balance).toFixed(2)}` : "—"}
            </Text>
            <View style={styles.walletButtons}>
              <Pressable
                style={styles.topUpButton}
                onPress={() => router.push("./wallet")}
              >
                <Text style={styles.topUpButtonText}>Top Up</Text>
              </Pressable>
              <Pressable style={{ justifyContent: "center" }}>
                <Text style={styles.transactionLink}>Transaction History</Text>
              </Pressable>
            </View>
          </View>
        </LinearGradient>

        {/* Quick Actions */}
        <View style={styles.quickActionsGrid}>
          <Pressable
            style={styles.quickActionButton}
            onPress={() => router.push("./route")}
          >
            <MaterialIcons name="route" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Plan Route</Text>
          </Pressable>
          <Pressable
            style={styles.quickActionButton}
            onPress={() => router.push("./tap")}
          >
            <MaterialIcons name="cell-tower" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Tap to Ride</Text>
          </Pressable>
          <Pressable
            style={styles.quickActionButton}
            onPress={() => router.push("./trips")}
          >
            <MaterialIcons name="history" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>My Trips</Text>
          </Pressable>
          <Pressable
            style={styles.quickActionButton}
            onPress={() => router.push("./wallet")}
          >
            <MaterialIcons name="account-balance-wallet" size={isSmallScreen ? 24 : 28} color={colors.primary} />
            <Text style={styles.quickActionLabel}>Top Up</Text>
          </Pressable>
        </View>

        {/* Recent Trips */}
        <Text style={styles.sectionTitle}>Recent Trips</Text>
        <View style={styles.recentTripsContainer}>
          {recentTrips.map((trip) => {
            const fare = trip.discountedFare ?? trip.baseFare;
            return (
              <View key={trip.tripId} style={styles.tripCard}>
                <View style={styles.tripIcon}>
                  <MaterialIcons name="directions-bus" size={isSmallScreen ? 18 : 20} color={colors.background} />
                </View>
                <View style={styles.tripInfo}>
                  <Text style={styles.tripRoute}>
                    {trip.status.charAt(0) + trip.status.slice(1).toLowerCase()}
                  </Text>
                  <Text style={styles.tripDate}>
                    {new Date(trip.startedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </Text>
                </View>
                <Text style={styles.tripFare}>
                  {fare !== null ? `NPR ${Number(fare).toFixed(2)}` : "—"}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
