import { View, Text, StyleSheet, ActivityIndicator, useWindowDimensions } from "react-native";
import { showAlert } from "@/lib/alert";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "react-native-qrcode-svg";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { LowBalanceWarning } from "@/components/low-balance-warning";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useWalletBalance } from "@/hooks/queries/use-wallet";
import { useActiveTrip } from "@/hooks/queries/use-trips";
import { generateQrToken } from "@/lib/api/services/token.service";
import { getTrip } from "@/lib/api/services/trip.service";
import * as tickets from "@/lib/api/services/ticket.service";
import * as hce from "@/lib/nfc/hce";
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
  const { activeTrip, isLoading: tripLoading } = useActiveTrip({ poll: true, intervalMs: 3000 });

  // Full detail (route + board stop) for the active trip, for a richer on-trip view.
  const tripDetail = useQuery({
    queryKey: ["activeTripDetail", activeTrip?.tripId],
    queryFn: () => getTrip(activeTrip!.tripId),
    enabled: Boolean(activeTrip?.tripId),
  });

  const [token, setToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number>(0);
  // Set when the shown code is a saved ticket rather than a live one-off code.
  const [offlineTicket, setOfflineTicket] = useState<tickets.CachedTicket | null>(null);
  const [generating, setGenerating] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // A QR code is single-use: the server burns its nonce on the first scan. Once that
  // happens the code on screen is dead, so a live countdown next to it is a lie.
  const [consumed, setConsumed] = useState(false);
  // True once the phone is presenting the token over NFC, so the screen can say "tap or scan".
  const [nfcState, setNfcState] = useState<hce.NfcState>("unsupported");
  const prevTripId = useRef<string | null>(null);

  // Single 1s tick drives both the QR countdown and the ride timer.
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // The conductor's scan is what changes the trip state, so that transition is the only
  // signal the passenger's phone gets that its code was used.
  const regenerate = useCallback(async () => {
    if (!user) return;
    setConsumed(false);
    setGenerating(true);
    try {
      const response = await generateQrToken(user.id);
      setToken(response.token);
      setExpiresAt(Date.now() + TOKEN_TTL_MS);
      setOfflineTicket(null);
      // Keep the saved ticket's remaining value fresh while we have a connection.
      void tickets.syncCachedTicket();
    } catch {
      // No connection: fall back to the saved ticket, which is signed and needs no server.
      const cached = await tickets.readCachedTicket();
      if (cached) {
        setToken(cached.holdToken);
        setExpiresAt(Date.parse(cached.expiresAt));
        setOfflineTicket(cached);
      } else {
        showAlert(
          "No connection",
          "Buy a travel ticket while you're online — it works without internet.",
        );
      }
    } finally {
      setGenerating(false);
    }
  }, [user]);

  // Always keep a code available — it's scanned to board AND to get off.
  useEffect(() => {
    if (user && !token && !generating) {
      void regenerate();
    }
  }, [user, token, generating, regenerate]);

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;
  const qrSize = Math.min(220, width - 120);

  // A code is single use: the server burns its nonce on the first scan. The trip changing
  // is proof the conductor just used the one on screen, so fetch another immediately —
  // otherwise the passenger shows a spent code at tap-out and is told it is already used.
  useEffect(() => {
    const current = activeTrip?.tripId ?? null;
    const previous = prevTripId.current;
    if (previous === current) return;
    prevTripId.current = current;
    if (previous === null && current === null) return;

    // A travel ticket stays valid until its value runs out, so it is not replaced.
    if (offlineTicket) return;
    if (!current && previous) setConsumed(true);
    void regenerate();
  }, [activeTrip?.tripId, offlineTicket, regenerate]);

  // The same token goes out over both channels: shown as a QR and presented over NFC.
  // Whichever the conductor uses, the server sees one signed, single-use credential.
  // Declared before the loading guard below: hooks cannot sit after an early return.
  useEffect(() => {
    if (!hce.HCE_SUPPORTED) return;
    const usable = token != null && expiresAt > now && !consumed;
    if (!usable) {
      void hce.stopPresenting();
      return;
    }
    let cancelled = false;
    void hce.presentToken(token).then((state) => {
      if (!cancelled) setNfcState(state);
    });
    return () => {
      cancelled = true;
      void hce.stopPresenting();
    };
    // `now` ticks every second; presenting is keyed on the token, not the clock, so it
    // is deliberately not a dependency — only the transition into expiry matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, consumed, expiresAt]);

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
    ticketBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 16,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.success,
      backgroundColor: colors.surface,
    },
    ticketBannerText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.success,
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
    nfcHint: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 10,
    },
    nfcHintText: {
      fontSize: 12,
      color: colors.muted,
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

              <View style={styles.qrCard}>
                {token && !expired ? (
                  <QRCode value={token} size={qrSize * 0.75} backgroundColor="#FFFFFF" color="#000000" />
                ) : (
                  <View style={[styles.qrExpired, { height: qrSize * 0.75, width: qrSize * 0.75 }]}>
                    <MaterialIcons name="timer-off" size={48} color={colors.muted} />
                    <Text style={styles.hint}>Tap “New code” to refresh</Text>
                  </View>
                )}
              </View>
              <Text style={styles.hint}>Show this QR to the conductor when you get off.</Text>
            </View>
          ) : (
            <>
              <Text style={styles.title}>
                {nfcState === "ready"
                  ? "Tap or show this code to the conductor"
                  : "Show this code to the conductor"}
              </Text>
              <View style={styles.qrCard}>
                {generating || tripLoading ? (
                  <View style={styles.qrExpired}>
                    <ActivityIndicator color={colors.primary} size="large" />
                  </View>
                ) : consumed ? (
                  <View style={styles.qrExpired}>
                    <MaterialIcons name="check-circle" size={64} color={colors.success} />
                    <Text style={styles.hint}>Scanned — trip ended</Text>
                    <Text style={styles.hint}>Each code works once. Tap “New code” for another.</Text>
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
              {/*
                Always say something on an NFC-capable phone. Showing the hint only on
                success meant a passenger with NFC switched off saw nothing at all and had
                no idea tapping was even an option.
              */}
              {hce.HCE_SUPPORTED && !consumed && (
                <View style={styles.nfcHint}>
                  <MaterialIcons
                    name={nfcState === "ready" ? "contactless" : "info-outline"}
                    size={16}
                    color={nfcState === "ready" ? colors.success : colors.muted}
                  />
                  <Text style={styles.nfcHintText}>
                    {nfcState === "ready"
                      ? "Hold your phone near the conductor's"
                      : "Turn on NFC to tap instead"}
                  </Text>
                </View>
              )}
              {offlineTicket ? (
                <View style={styles.ticketBanner}>
                  <MaterialIcons name="confirmation-number" size={16} color={colors.success} />
                  <Text style={styles.ticketBannerText}>
                    Offline ticket · NPR {Number(offlineTicket.remainingAmount).toFixed(2)} left
                  </Text>
                </View>
              ) : (
                token &&
                !expired &&
                !consumed && (
                  <Text
                    style={[
                      styles.countdown,
                      { color: msLeft < 60_000 ? colors.warning : colors.muted },
                    ]}
                  >
                    Expires in {formatCountdown(msLeft)}
                  </Text>
                )
              )}
              <View style={styles.walletRow}>
                <MaterialIcons name="account-balance-wallet" size={16} color={colors.muted} />
                <Text style={styles.walletText}>
                  Balance:{" "}
                  {wallet.data
                    ? `NPR ${Number(wallet.data.availableBalance ?? wallet.data.balance).toFixed(2)}`
                    : "loading…"}
                </Text>
              </View>
              <View style={styles.fareTypePill}>
                <Text style={styles.fareTypeText}>{user.userType} FARE</Text>
              </View>
            </>
          )}
        </View>

        {/* No self tap-out: the conductor scans the passenger's QR to end the trip. */}
        <View style={styles.bottomButtons}>
          <LowBalanceWarning wallet={wallet.data} />
          <Button onPress={regenerate} fullWidth disabled={generating}>
            {generating ? "Generating…" : "New code"}
          </Button>
        </View>
      </View>
    </ScreenContainer>
  );
}
