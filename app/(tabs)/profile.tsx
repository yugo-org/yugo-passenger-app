import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  ActivityIndicator,
  Modal,
  } from "react-native";
import { showAlert } from "@/lib/alert";
import { useState } from "react";
import { useRouter, type Href } from "expo-router";
import Constants from "expo-constants";
import { MaterialIcons } from "@expo/vector-icons";
import { AppHeader } from "@/components/app-header";
import { ScreenContainer } from "@/components/screen-container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useVerificationRequests, latestRequest } from "@/hooks/queries/use-verification";
import { updateProfile } from "@/lib/api/services/auth.service";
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
  const setUser = useAuthStore((state) => state.setUser);
  const [loggingOut, setLoggingOut] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const { width } = useWindowDimensions();
  const verificationRequests = useVerificationRequests(user?.id);

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  // user.kycStatus is a snapshot from login and never refreshes — the latest
  // verification request (if any) is the source of truth for current status.
  const latest = latestRequest(verificationRequests.data);
  const kycStatus = latest?.kycStatus ?? latest?.status ?? user?.kycStatus ?? "NOT_SUBMITTED";

  const openEdit = () => {
    setDraftName(user?.fullName ?? "");
    setDraftEmail(user?.email ?? "");
    setEditing(true);
  };

  const handleSave = async () => {
    if (!user) return;
    const fullName = draftName.trim();
    const email = draftEmail.trim();
    if (!fullName) {
      showAlert("Name required", "Enter the name that should appear on your account.");
      return;
    }
    setSaving(true);
    try {
      // Email is optional; send undefined rather than "" so it isn't cleared by accident.
      const updated = await updateProfile(user.id, { fullName, email: email || undefined });
      setUser(updated);
      setEditing(false);
    } catch (error) {
      showAlert(
        "Could not save",
        error instanceof Error ? error.message : "Something went wrong. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    showAlert("Log out?", "You can log back in with your phone number and password.", [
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
    editLink: {
      fontSize: isSmallScreen ? 12 : 13,
      fontWeight: "700",
      color: colors.primary,
      marginTop: 8,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: horizontalPadding,
      paddingTop: 24,
      paddingBottom: 40,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 16,
    },
    modalButtons: {
      gap: 12,
    },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <AppHeader title="Profile" subtitle="Your account" />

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
          <Pressable onPress={openEdit} hitSlop={8} accessibilityRole="button">
            <Text style={styles.editLink}>Edit profile</Text>
          </Pressable>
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
            <Text style={styles.infoValue}>{kycStatus.replace(/_/g, " ")}</Text>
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

      <Modal
        visible={editing}
        transparent
        animationType="slide"
        onRequestClose={() => setEditing(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit profile</Text>
            <TextInput
              label="Full name"
              placeholder="Your name"
              value={draftName}
              onChangeText={setDraftName}
              icon="person"
            />
            <TextInput
              label="Email"
              placeholder="you@example.com"
              value={draftEmail}
              onChangeText={setDraftEmail}
              icon="email"
            />
            <View style={styles.modalButtons}>
              <Button onPress={() => void handleSave()} disabled={saving} fullWidth>
                {saving ? "Saving..." : "Save"}
              </Button>
              <Button onPress={() => setEditing(false)} variant="secondary" fullWidth>
                Cancel
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
