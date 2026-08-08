import { View, Text, StyleSheet, ActivityIndicator, useWindowDimensions } from "react-native";
import { showAlert } from "@/lib/alert";
import { useCallback, useEffect, useState } from "react";
import QRCode from "react-native-qrcode-svg";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useWalletBalance } from "@/hooks/queries/use-wallet";
import { useActiveTrip, useEndTrip } from "@/hooks/queries/use-trips";
import { generateQrToken } from "@/lib/api/services/token.service";
import { getTrip } from "@/lib/api/services/trip.service";
import { getCurrentCoords } from "@/lib/location";
import { useQuery } from "@tanstack/react-query";

/** Backend QR tokens are valid ~5 minutes. */
const TOKEN_TTL_MS = 5 * 60_000;

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatElapsed(sinceIso: string, now: number): string {
  const totalSeconds = Math.max(0, Math.floor((now - Date.parse(sinceIso)) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function TapScreen() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const user = useAuthStore((state) => state.user);
  const wallet = useWalletBalance();
  const { activeTrip, isLoading: tripLoading } = useActiveTrip({ poll: true });
  const endTrip = useEndTrip();

  // Full detail (route + board stop) for the active trip, for a richer on-trip view.
  const tripDetail = useQuery({
    queryKey: ["activeTripDetail", activeTrip?.tripId],
    queryFn: () => getTrip(activeTrip!.tripId),
    enabled: Boolean(activeTrip?.tripId),
  });

  const [token, setToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const [generating, setGenerating] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Single 1s tick drives both the QR countdown and the ride timer.
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const regenerate = useCallback(async () => {
    if (!user) return;
    setGenerating(true);
    try {
      const response = await generateQrToken(user.id);
      setToken(response.token);
      setExpiresAt(Date.now() + TOKEN_TTL_MS);
    } catch (error) {
      showAlert("Could not generate code", error instanceof Error ? error.message : "Try again.");
    } finally {
      setGenerating(false);
    }
  }, [user]);

  // Generate a code when the passenger is not on a trip and has none yet.
  useEffect(() => {
    if (user && !activeTrip && !token && !generating) {
      void regenerate();
    }
  }, [user, activeTrip, token, generating, regenerate]);

  const handleTapOut = async () => {
    if (!activeTrip) return;
    const coords = await getCurrentCoords();
    try {
      const result = await endTrip.mutateAsync({
        tripId: activeTrip.tripId,
        request: { lat: coords?.lat ?? 0, lon: coords?.lon ?? 0, method: "QR" },
      });
      const fare = result.discountedFare ?? result.baseFare;
      showAlert(
        "Trip Completed",
        fare != null ? `Fare charged: NPR ${fare.toFixed(2)}` : "Thanks for riding with Yugo!",
      );
      setToken(null);
    } catch (error) {
      showAlert("Tap out failed", error instanceof Error ? error.message : "Try again.");
    }
  };

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;
  const qrSize = Math.min(220, width - 120);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: horizontalPadding,
      paddingTop: 24,
      paddingBottom: 16,
      justifyContent: "space-between",
    },
    centerContent: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    qrCard: {
      backgroundColor: "#FFFFFF",
      borderRadius: 20,
      padding: isSmallScreen ? 20 : 24,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    qrExpired: {
      width: qrSize,
      height: qrSize,
      justifyContent: "center",
      alignItems: "center",
    },
    title: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 16,
      textAlign: "center",
    },
    countdown: {
      fontSize: 14,
      fontWeight: "600",
      marginTop: 16,
    },
    hint: {
      fontSize: 13,
      color: colors.muted,
      marginTop: 8,
      textAlign: "center",
    },
    walletRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 20,
    },
    walletText: {
      fontSize: 13,
      color: colors.muted,
    },
    fareTypePill: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      marginTop: 12,
      backgroundColor: colors.warning,
    },
    fareTypeText: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.background,
    },
    ridingContent: {
      alignItems: "center",
      gap: 12,
      alignSelf: "stretch",
    },
    ridingTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: colors.foreground,
    },
    timerText: {
      fontSize: 28,
      fontWeight: "700",
      color: colors.success,
      fontVariant: ["tabular-nums"],
    },
    statusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.success,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.success,
    },
    statusBadgeText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.success,
      letterSpacing: 0.5,
    },
    tripCard: {
      alignSelf: "stretch",
      marginTop: 8,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
    },
    tripRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    tripLabel: {
      fontSize: 13,
      color: colors.muted,
    },
    tripValue: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.foreground,
      flexShrink: 1,
      textAlign: "right",
    },
    bottomButtons: {
      gap: 12,
      paddingBottom: 8,
    },
  });

  if (!user) {
    return (
      <ScreenContainer>
        <View style={styles.centerContent}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const msLeft = expiresAt - now;
  const expired = token != null && msLeft <= 0;

  return (
    <ScreenContainer containerClassName="bg-background">
      <View style={styles.container}>
        <View style={styles.centerContent}>
          {activeTrip ? (
            <View style={styles.ridingContent}>
              <View style={styles.statusBadge}>
                <View style={styles.statusDot} />
                <Text style={styles.statusBadgeText}>IN PROGRESS</Text>
              </View>
              <MaterialIcons name="directions-bus" size={64} color={colors.success} />
              <Text style={styles.ridingTitle}>On a trip</Text>
              <Text style={styles.timerText}>{formatElapsed(activeTrip.startedAt, now)}</Text>

              <View style={styles.tripCard}>
                <View style={styles.tripRow}>
                  <Text style={styles.tripLabel}>Route</Text>
                  <Text style={styles.tripValue} numberOfLines={1}>
                    {tripDetail.data
                      ? `${tripDetail.data.routeCode ?? ""} ${tripDetail.data.routeName ?? ""}`.trim() || "—"
                      : "…"}
                  </Text>
                </View>
                <View style={styles.tripRow}>
                  <Text style={styles.tripLabel}>Boarded</Text>
                  <Text style={styles.tripValue} numberOfLines={1}>
                    {tripDetail.data?.startStop?.name ?? "—"}
                    {"  ·  "}
                    {new Date(activeTrip.startedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
                <View style={styles.tripRow}>
                  <Text style={styles.tripLabel}>Fare</Text>
                  <Text style={styles.tripValue}>Charged on tap-out (by distance)</Text>
                </View>
              </View>

              <Text style={styles.hint}>
                Show your QR to the conductor when you alight, or tap out below.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.title}>Show this code to the conductor</Text>
              <View style={styles.qrCard}>
                {generating || tripLoading ? (
                  <View style={styles.qrExpired}>
                    <ActivityIndicator color={colors.primary} size="large" />
                  </View>
                ) : token && !expired ? (
                  <QRCode value={token} size={qrSize} backgroundColor="#FFFFFF" color="#000000" />
                ) : (
                  <View style={styles.qrExpired}>
                    <MaterialIcons name="timer-off" size={64} color={colors.muted} />
                    <Text style={styles.hint}>Code expired</Text>
                  </View>
                )}
              </View>
              {token && !expired && (
                <Text
                  style={[
                    styles.countdown,
                    { color: msLeft < 60_000 ? colors.warning : colors.muted },
                  ]}
                >
                  Expires in {formatCountdown(msLeft)}
                </Text>
              )}
              <View style={styles.walletRow}>
                <MaterialIcons name="account-balance-wallet" size={16} color={colors.muted} />
                <Text style={styles.walletText}>
                  Balance:{" "}
                  {wallet.data ? `NPR ${Number(wallet.data.balance).toFixed(2)}` : "loading…"}
                </Text>
              </View>
              <View style={styles.fareTypePill}>
                <Text style={styles.fareTypeText}>{user.userType} FARE</Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.bottomButtons}>
          {activeTrip ? (
            <Button onPress={handleTapOut} variant="success" fullWidth disabled={endTrip.isPending}>
              {endTrip.isPending ? "Ending trip…" : "Tap Out"}
            </Button>
          ) : (
            <Button onPress={regenerate} fullWidth disabled={generating}>
              {generating ? "Generating…" : "New Code"}
            </Button>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
