import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useState } from "react";
import { useRouter, type Href } from "expo-router";
import Constants from "expo-constants";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { Card } from "@/components/ui/card";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import type { UserType } from "@/lib/api/types";

function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

const USER_TYPE_LABELS: Record<UserType, string> = {
  REGULAR: "Regular",
  STUDENT: "Student",
  SENIOR: "Senior",
  DISABLED: "Disabled",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [loggingOut, setLoggingOut] = useState(false);
  const { width } = useWindowDimensions();

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  const handleLogout = () => {
    Alert.alert("Log out?", "You can log back in with your phone number and password.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          await logout();
          setLoggingOut(false);
        },
      },
    ]);
  };

  const styles = StyleSheet.create({
    backRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 8,
      marginBottom: isSmallScreen ? 16 : 24,
      paddingHorizontal: horizontalPadding,
    },
    backButton: {
      minWidth: 44,
      minHeight: 44,
      justifyContent: "center",
      alignItems: "flex-start",
    },
    backTitle: {
      fontSize: isSmallScreen ? 20 : 24,
      fontWeight: "700",
      color: colors.foreground,
    },
    identityBlock: {
      alignItems: "center",
      marginBottom: isSmallScreen ? 16 : 24,
      paddingHorizontal: horizontalPadding,
    },
    avatar: {
      width: isSmallScreen ? 72 : 80,
      height: isSmallScreen ? 72 : 80,
      borderRadius: isSmallScreen ? 36 : 40,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    avatarText: {
      color: colors.background,
      fontSize: isSmallScreen ? 24 : 28,
      fontWeight: "800",
    },
    name: {
      fontSize: isSmallScreen ? 18 : 20,
      fontWeight: "700",
      color: colors.foreground,
    },
    phone: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      marginTop: 4,
    },
    infoCard: {
      marginHorizontal: horizontalPadding,
      marginBottom: isSmallScreen ? 16 : 24,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: isSmallScreen ? 8 : 10,
    },
    infoLabel: {
      flex: 1,
      fontSize: isSmallScreen ? 13 : 14,
      color: colors.muted,
    },
    infoValue: {
      fontSize: isSmallScreen ? 13 : 14,
      fontWeight: "600",
      color: colors.foreground,
      flexShrink: 1,
      textAlign: "right",
    },
    logoutButton: {
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.error,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 8,
      marginHorizontal: horizontalPadding,
    },
    logoutText: {
      color: colors.error,
      fontSize: isSmallScreen ? 14 : 15,
      fontWeight: "700",
    },
    footer: {
      fontSize: isSmallScreen ? 11 : 12,
      color: colors.muted,
      textAlign: "center",
      marginTop: 16,
      marginBottom: 24,
    },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.backRow}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <MaterialIcons name="chevron-left" size={28} color={colors.foreground} />
          </Pressable>
          <Text style={styles.backTitle}>Profile</Text>
        </View>

        <View style={styles.identityBlock}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.fullName ? getInitials(user.fullName) : "?"}
            </Text>
          </View>
          <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
            {user?.fullName ?? "Passenger"}
          </Text>
          <Text style={styles.phone}>{user?.phone ?? ""}</Text>
        </View>

        <Card style={styles.infoCard} padding="lg">
          <View style={styles.infoRow}>
            <MaterialIcons name="email" size={20} color={colors.muted} />
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue} numberOfLines={1} ellipsizeMode="middle">
              {user?.email ?? "—"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="confirmation-number" size={20} color={colors.muted} />
            <Text style={styles.infoLabel}>Fare type</Text>
            <Text style={styles.infoValue}>
              {user?.userType ? USER_TYPE_LABELS[user.userType] : "—"}
            </Text>
          </View>
          <Pressable
            style={styles.infoRow}
            onPress={() => router.push("/kyc" as Href)}
            accessibilityRole="button"
            accessibilityLabel="Verify account"
          >
            <MaterialIcons name="verified-user" size={20} color={colors.muted} />
            <Text style={styles.infoLabel}>KYC status</Text>
            <Text style={styles.infoValue}>{user?.kycStatus ?? "—"}</Text>
            <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
          <View style={styles.infoRow}>
            <MaterialIcons name="event" size={20} color={colors.muted} />
            <Text style={styles.infoLabel}>Member since</Text>
            <Text style={styles.infoValue}>{formatDate(user?.createdAt)}</Text>
          </View>
        </Card>

        <Pressable
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={loggingOut}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          {loggingOut ? (
            <ActivityIndicator color={colors.error} size="small" />
          ) : (
            <MaterialIcons name="logout" size={20} color={colors.error} />
          )}
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>

        <Text style={styles.footer}>Yugo v{appVersion}</Text>
      </ScrollView>
    </ScreenContainer>
  );
}
