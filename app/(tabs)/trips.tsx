import { ScrollView, Text, View, TouchableOpacity, StyleSheet, Pressable, useWindowDimensions, RefreshControl } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAppStore } from "@/lib/store";
import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";

export default function TripsScreen() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { user } = useAppStore();
  const [filterType, setFilterType] = useState<"all" | "completed" | "ongoing">("all");
  const [refreshing, setRefreshing] = useState(false);

  const isSmallScreen = width < 480;
  const isMediumScreen = width < 768;

  // Mock trip data
  const mockTrips = [
    { id: 1, type: "debit", amount: 25, date: "Today", description: "Thamel → Airport", status: "completed" },
    { id: 2, type: "debit", amount: 30, date: "Yesterday", description: "Patan → Bhaktapur", status: "completed" },
    { id: 3, type: "credit", amount: 500, date: "2 days ago", description: "Top-up", status: "added" },
    { id: 4, type: "debit", amount: 20, date: "3 days ago", description: "Kathmandu → Pokhara", status: "completed" },
    { id: 5, type: "debit", amount: 15, date: "4 days ago", description: "Local Route", status: "completed" },
  ];

  const filteredTrips = mockTrips.filter((trip: any) => {
    if (filterType === "all") return true;
    if (filterType === "completed") return trip.type === "debit";
    if (filterType === "ongoing") return trip.type === "credit";
    return true;
  });

  const onRefresh = async () => {
    setRefreshing(true);
    // Simulate API call to fetch updated trips
    await new Promise(resolve => setTimeout(resolve, 1500));
    setRefreshing(false);
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: isSmallScreen ? 12 : 16,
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
      paddingHorizontal: isSmallScreen ? 12 : 16,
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
      paddingHorizontal: isSmallScreen ? 12 : 16,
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
      paddingHorizontal: 16,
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
      paddingHorizontal: isSmallScreen ? 12 : 16,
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
  const totalSpent = filteredTrips
    .filter((t: any) => t.type === "debit")
    .reduce((sum: number, t: any) => sum + t.amount, 0);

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
        {filteredTrips.length > 0 ? (
          <View style={styles.tripsContainer}>
            {filteredTrips.map((trip: any, idx: number) => (
              <View key={idx} style={styles.tripCard}>
                <View style={styles.tripIconContainer}>
                  <MaterialIcons
                    name={trip.type === "debit" ? "directions-bus" : "account-balance-wallet"}
                    size={isSmallScreen ? 18 : 20}
                    color={colors.background}
                  />
                </View>
                <View style={styles.tripContent}>
                  <Text style={styles.tripRoute}>
                    {trip.type === "debit" ? trip.description : "Wallet Top-up"}
                  </Text>
                  <View style={styles.tripDetails}>
                    <Text style={styles.tripDate}>{trip.date}</Text>
                    <Text style={styles.tripStatus}>
                      {trip.type === "debit" ? "Completed" : "Added"}
                    </Text>
                  </View>
                </View>
                <View style={styles.tripFareContainer}>
                  <Text style={styles.tripFare}>
                    {trip.type === "debit" ? "-" : "+"}NPR {trip.amount.toFixed(2)}
                  </Text>
                  <Text style={styles.tripFareLabel}>{trip.description}</Text>
                </View>
              </View>
            ))}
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
