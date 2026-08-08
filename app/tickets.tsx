import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { MaterialIcons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ScreenContainer } from "@/components/screen-container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import { useColors } from "@/hooks/use-colors";
import { showAlert } from "@/lib/alert";
import { useWalletBalance } from "@/hooks/queries/use-wallet";
import * as tickets from "@/lib/api/services/ticket.service";
import type { Ticket } from "@/lib/api/services/ticket.service";

const AMOUNTS = [100, 500, 1000];
// Capped at a day on purpose: a ticket is a signed token that can be spent with the phone
// offline, so the window in which a lost or copied one is worth anything stays short.
const VALIDITY = [
  { label: "6 hours", hours: 6 },
  { label: "12 hours", hours: 12 },
  { label: "1 day", hours: 24 },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function TicketsScreen() {
  const colors = useColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const wallet = useWalletBalance();

  const [amount, setAmount] = useState(AMOUNTS[0]);
  const [hours, setHours] = useState(VALIDITY[VALIDITY.length - 1].hours);
  const [issued, setIssued] = useState<Ticket | null>(null);

  const list = useQuery({ queryKey: ["tickets"], queryFn: tickets.listTickets });
  const active = (list.data ?? []).filter((t) => t.status === "ACTIVE");
  const past = (list.data ?? []).filter((t) => t.status !== "ACTIVE");

  const available = wallet.data?.availableBalance ?? wallet.data?.balance ?? 0;
  const canBuy = available >= amount;

  const buy = useMutation({
    mutationFn: () => tickets.createTicket(amount, hours),
    onSuccess: (t) => {
      setIssued(t);
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
      void wallet.refetch();
    },
    onError: (e) => showAlert("Could not buy ticket", e instanceof Error ? e.message : "Try again."),
  });

  const cancel = useMutation({
    mutationFn: (holdId: string) => tickets.cancelTicket(holdId),
    onSuccess: () => {
      showAlert("Ticket cancelled", "Unused value is back in your wallet.");
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
      void wallet.refetch();
    },
    onError: (e) => showAlert("Could not cancel", e instanceof Error ? e.message : "Try again."),
  });

  /** Save the ticket as a PDF so it survives a dead battery or a reinstall. */
  const download = async (t: Ticket) => {
    if (!t.holdToken) {
      showAlert("Nothing to save", "This ticket's code is only available when it is issued.");
      return;
    }
    const qr = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(t.holdToken)}`;
    const html = `
      <html><body style="font-family:-apple-system,Helvetica,sans-serif;padding:40px;text-align:center">
        <h2 style="margin:0 0 4px">Yugo travel ticket</h2>
        <p style="color:#666;margin:0 0 24px">Show this code to the conductor</p>
        <img src="${qr}" width="320" height="320" />
        <h1 style="margin:24px 0 4px">NPR ${t.lockedAmount.toFixed(2)}</h1>
        <p style="color:#666;margin:0">Valid until ${new Date(t.expiresAt).toLocaleString()}</p>
        <p style="color:#999;font-size:12px;margin-top:32px">Ticket ${t.holdId}</p>
      </body></html>`;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
    } catch {
      showAlert("Could not save", "Try again.");
    }
  };

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    section: { marginBottom: 16, padding: 16 },
    label: { fontSize: 12, fontWeight: "700", color: colors.muted, textTransform: "uppercase", marginBottom: 10 },
    pillRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 16 },
    pill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
    pillOn: { borderColor: colors.primary, backgroundColor: colors.primary },
    pillText: { fontSize: 13, fontWeight: "600", color: colors.foreground },
    pillTextOn: { fontSize: 13, fontWeight: "600", color: colors.background },
    muted: { fontSize: 13, color: colors.muted },
    qrWrap: { alignItems: "center", gap: 12, paddingVertical: 8 },
    qrCard: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16 },
    amount: { fontSize: 24, fontWeight: "700", color: colors.foreground },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 },
    ticketTitle: { fontSize: 15, fontWeight: "700", color: colors.foreground },
    bar: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden", marginTop: 8 },
    barFill: { height: 6, backgroundColor: colors.success },
    actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 16 }}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={styles.title}>Travel tickets</Text>
        </View>

        {/* Just-issued ticket — the one moment the QR is shown in full */}
        {issued && (
          <Card style={styles.section} padding="lg">
            <View style={styles.qrWrap}>
              <Text style={styles.label}>Your ticket is ready</Text>
              {issued.holdToken && (
                <View style={styles.qrCard}>
                  <QRCode value={issued.holdToken} size={180} backgroundColor="#FFFFFF" color="#000000" />
                </View>
              )}
              <Text style={styles.amount}>NPR {issued.lockedAmount.toFixed(2)}</Text>
              <Text style={styles.muted}>
                Works without internet · valid to {formatDate(issued.expiresAt)}
              </Text>
              <View style={styles.actions}>
                <Button onPress={() => download(issued)} variant="secondary">
                  Save as PDF
                </Button>
                <Button onPress={() => setIssued(null)}>Done</Button>
              </View>
            </View>
          </Card>
        )}

        {/* Buy */}
        <Card style={styles.section}>
          <Text style={styles.label}>Buy a ticket</Text>
          <Text style={[styles.muted, { marginBottom: 12 }]}>
            Locks money from your wallet so you can ride with no internet. Unused value comes back
            when it expires or you cancel.
          </Text>

          <View style={styles.pillRow}>
            {AMOUNTS.map((a) => (
              <Pressable key={a} style={[styles.pill, amount === a && styles.pillOn]} onPress={() => setAmount(a)}>
                <Text style={amount === a ? styles.pillTextOn : styles.pillText}>NPR {a}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.pillRow}>
            {VALIDITY.map((v) => (
              <Pressable key={v.hours} style={[styles.pill, hours === v.hours && styles.pillOn]} onPress={() => setHours(v.hours)}>
                <Text style={hours === v.hours ? styles.pillTextOn : styles.pillText}>{v.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.muted}>Available in wallet: NPR {Number(available).toFixed(2)}</Text>
          <View style={{ marginTop: 12 }}>
            <Button onPress={() => buy.mutate()} fullWidth disabled={!canBuy || buy.isPending}>
              {buy.isPending ? "Buying…" : canBuy ? `Buy NPR ${amount} ticket` : "Not enough balance"}
            </Button>
          </View>
        </Card>

        {/* Active */}
        <Card style={styles.section}>
          <Text style={styles.label}>Active</Text>
          {list.isLoading && <ActivityIndicator color={colors.primary} />}
          {list.isError && !list.isLoading && (
            <ErrorState message="Could not load your tickets." onRetry={() => void list.refetch()} />
          )}
          {!list.isLoading && !list.isError && active.length === 0 && (
            <Text style={styles.muted}>No active ticket. Buy one above to ride offline.</Text>
          )}
          {active.map((t) => {
            const used = t.lockedAmount > 0 ? t.settledAmount / t.lockedAmount : 0;
            return (
              <View key={t.holdId}>
                <View style={styles.row}>
                  <View>
                    <Text style={styles.ticketTitle}>NPR {t.remainingAmount.toFixed(2)} left</Text>
                    <Text style={styles.muted}>
                      of NPR {t.lockedAmount.toFixed(2)} · to {formatDate(t.expiresAt)}
                    </Text>
                  </View>
                  <Pressable onPress={() => cancel.mutate(t.holdId)} disabled={cancel.isPending}>
                    <Text style={{ color: colors.error, fontWeight: "600", fontSize: 13 }}>Cancel</Text>
                  </Pressable>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${Math.min(100, used * 100)}%` }]} />
                </View>
              </View>
            );
          })}
        </Card>

        {/* History */}
        {past.length > 0 && (
          <Card style={styles.section}>
            <Text style={styles.label}>Finished</Text>
            {past.slice(0, 10).map((t) => (
              <View key={t.holdId} style={styles.row}>
                <Text style={styles.muted}>
                  NPR {t.lockedAmount.toFixed(2)} · spent {t.settledAmount.toFixed(2)}
                </Text>
                <Text style={styles.muted}>{t.status.toLowerCase()}</Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
