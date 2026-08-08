import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator, Platform } from "react-native";
import { useCallback, useState } from "react";
import { useRouter } from "expo-router";
import QRCode from "react-native-qrcode-svg";
import { MaterialIcons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import QRCodeGen from "qrcode";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ScreenContainer } from "@/components/screen-container";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import { useColors } from "@/hooks/use-colors";
import { showAlert } from "@/lib/alert";
import { useWalletBalance } from "@/hooks/queries/use-wallet";
import { useAuthStore } from "@/lib/stores/auth-store";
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

/** The printable ticket. Deliberately one page: a header, the code, and the terms. */
function ticketHtml(t: Ticket, qrDataUri: string, passenger: string | null): string {
  const issued = new Date(t.createdAt);
  const expires = new Date(t.expiresAt);
  const fmt = (d: Date) =>
    d.toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  @page { size: A5; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", Roboto, Helvetica, sans-serif; color: #1a1523; }
  .ticket { width: 100%; max-width: 520px; margin: 0 auto; }
  .head { background: #6D28D9; color: #fff; padding: 24px 28px; }
  .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; }
  .kind { font-size: 11px; text-transform: uppercase; letter-spacing: 2px; opacity: .85; margin-top: 2px; }
  .amount { font-size: 40px; font-weight: 800; margin-top: 18px; line-height: 1; }
  .amount small { font-size: 15px; font-weight: 600; opacity: .85; }
  .body { padding: 24px 28px; }
  .qr { text-align: center; padding: 8px 0 16px; }
  .qr img { width: 240px; height: 240px; }
  .qr p { margin: 10px 0 0; font-size: 13px; font-weight: 600; }
  .rows { width: 100%; border-collapse: collapse; margin-top: 8px; }
  .rows td { padding: 9px 0; border-bottom: 1px solid #ece9f2; font-size: 13px; }
  .rows td:last-child { text-align: right; font-weight: 600; }
  .rows tr:last-child td { border-bottom: 0; }
  .key { color: #6b6478; }
  .ref { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 10px; color: #8b8397; word-break: break-all; }
  .terms { margin-top: 18px; padding: 14px 16px; background: #f7f5fb; border-radius: 10px; font-size: 11px; line-height: 1.6; color: #4a4458; }
  .terms b { color: #1a1523; }
  .foot { padding: 0 28px 24px; font-size: 10px; color: #8b8397; }
</style></head>
<body><div class="ticket">
  <div class="head">
    <div class="brand">Yugo</div>
    <div class="kind">Travel Ticket</div>
    <div class="amount">NPR ${t.lockedAmount.toFixed(2)} <small>locked</small></div>
  </div>

  <div class="body">
    <div class="qr">
      <img src="${qrDataUri}" alt="Ticket code" />
      <p>Show this code to the conductor</p>
    </div>

    <table class="rows">
      ${passenger ? `<tr><td class="key">Passenger</td><td>${passenger}</td></tr>` : ""}
      <tr><td class="key">Issued</td><td>${fmt(issued)}</td></tr>
      <tr><td class="key">Valid until</td><td>${fmt(expires)}</td></tr>
      <tr><td class="key">Value remaining when printed</td><td>NPR ${t.remainingAmount.toFixed(2)}</td></tr>
      <tr><td class="key">Ticket reference</td><td class="ref">${t.holdId}</td></tr>
    </table>

    <div class="terms">
      <b>How this ticket works.</b> The amount above is held from your Yugo wallet and can only
      be spent on fares. Each fare is taken from the ticket until it runs out. Anything unspent
      returns to your wallet when the ticket expires or you release it.<br />
      <b>Keep it to yourself.</b> This code is what pays your fare, so anyone holding it can
      travel on your balance until it expires.<br />
      <b>Offline.</b> The code works without an internet connection. Rides taken offline are
      settled once either device is back online.
    </div>
  </div>

  <div class="foot">yugoo.online · support@yugoo.online</div>
</div></body></html>`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function TicketsScreen() {
  const colors = useColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const wallet = useWalletBalance();
  const user = useAuthStore((state) => state.user);

  const [amount, setAmount] = useState(AMOUNTS[0]);
  const [hours, setHours] = useState(VALIDITY[VALIDITY.length - 1].hours);
  const [issued, setIssued] = useState<Ticket | null>(null);
  // A ticket opened from the list. Its code lives on this device, not on the server, so
  // the QR is only available for the ticket this phone is actually carrying.
  const [opened, setOpened] = useState<Ticket | null>(null);
  const [openedToken, setOpenedToken] = useState<string | null>(null);

  const list = useQuery({ queryKey: ["tickets"], queryFn: tickets.listTickets });
  const active = (list.data ?? []).filter((t) => t.status === "ACTIVE");
  const past = (list.data ?? []).filter((t) => t.status !== "ACTIVE");

  const available = wallet.data?.availableBalance ?? wallet.data?.balance ?? 0;
  // One live ticket at a time, matching the server rule — so the button says why rather
  // than letting the purchase fail.
  const hasActive = active.length > 0;
  const canBuy = available >= amount && !hasActive;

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
    onSuccess: (result) => {
      const released = Number(result?.releasedAmount ?? result?.remainingAmount ?? 0);
      const spent = Number(result?.settledAmount ?? 0);
      showAlert(
        "Ticket released",
        spent > 0
          ? `NPR ${released.toFixed(2)} is back in your wallet. NPR ${spent.toFixed(2)} was already spent on fares and cannot be returned.`
          : `NPR ${released.toFixed(2)} is back in your wallet.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["tickets"] });
      void wallet.refetch();
    },
    onError: (e) => showAlert("Could not release", e instanceof Error ? e.message : "Try again."),
  });

  const openTicket = useCallback(async (t: Ticket) => {
    setOpened(t);
    const cached = await tickets.readCachedTicket();
    setOpenedToken(cached?.holdId === t.holdId ? cached.holdToken : (t.holdToken ?? null));
  }, []);

  const usage = useQuery({
    queryKey: ["ticketUsage", opened?.holdId],
    queryFn: () => tickets.getTicketUsage(opened!.holdId),
    enabled: Boolean(opened),
  });

  /** Releasing is not reversible and may return less than was locked, so spell it out. */
  const confirmRelease = (t: Ticket) => {
    const spent = t.settledAmount;
    showAlert(
      "Release this ticket?",
      spent > 0
        ? `NPR ${t.remainingAmount.toFixed(2)} of NPR ${t.lockedAmount.toFixed(2)} comes back to your wallet. NPR ${spent.toFixed(2)} has already paid for rides and stays spent. The code stops working straight away.`
        : `NPR ${t.remainingAmount.toFixed(2)} comes back to your wallet and the code stops working straight away.`,
      [
        { text: "Keep ticket", style: "cancel" },
        { text: "Release", style: "destructive", onPress: () => cancel.mutate(t.holdId) },
      ],
    );
  };

  /** Save the ticket as a PDF so it survives a dead battery or a reinstall. */
  const download = async (t: Ticket) => {
    if (!t.holdToken) {
      showAlert("Nothing to save", "This ticket's code is only available when it is issued.");
      return;
    }
    let qrDataUri: string;
    try {
      // Rendered on the device. The token is a bearer credential that spends wallet
      // money, so it must not be handed to a third-party QR service to draw.
      qrDataUri = await QRCodeGen.toDataURL(t.holdToken, {
        width: 640,
        margin: 1,
        errorCorrectionLevel: "M",
      });
    } catch {
      showAlert("Could not save", "The ticket code could not be rendered.");
      return;
    }

    const html = ticketHtml(t, qrDataUri, user?.fullName ?? null);

    try {
      if (Platform.OS === "web") {
        // printToFileAsync is unavailable on web, and the default print path would put the
        // whole app screen on the page. Print just the ticket in its own frame.
        await Print.printAsync({ html });
        return;
      }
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

        {/* A ticket opened from the list: its code, what it has paid for, and its state */}
        {opened && (
          <Card style={styles.section} padding="lg">
            <View style={styles.qrWrap}>
              <Text style={styles.label}>
                {opened.status === "ACTIVE" ? "Your ticket" : "Finished ticket"}
              </Text>
              {openedToken ? (
                <View style={styles.qrCard}>
                  <QRCode value={openedToken} size={180} backgroundColor="#FFFFFF" color="#000000" />
                </View>
              ) : (
                <Text style={[styles.muted, { textAlign: "center" }]}>
                  This ticket's code is held on the phone it was bought with, so it cannot be
                  shown here.
                </Text>
              )}
              <Text style={styles.amount}>NPR {opened.remainingAmount.toFixed(2)} left</Text>
              <Text style={styles.muted}>
                of NPR {opened.lockedAmount.toFixed(2)} · spent NPR {opened.settledAmount.toFixed(2)}
              </Text>
              <Text style={styles.muted}>
                {opened.status === "ACTIVE"
                  ? `Valid to ${formatDate(opened.expiresAt)}`
                  : opened.status.toLowerCase()}
              </Text>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.label}>Where it was used</Text>
              {usage.isLoading && <ActivityIndicator color={colors.primary} />}
              {!usage.isLoading && (usage.data ?? []).length === 0 && (
                <Text style={styles.muted}>No rides paid from this ticket yet.</Text>
              )}
              {(usage.data ?? []).map((u) => (
                <View key={u.tripId} style={styles.row}>
                  <Text style={styles.muted}>{new Date(u.startedAt).toLocaleString()}</Text>
                  <Text style={styles.ticketTitle}>NPR {Number(u.discountedFare ?? 0).toFixed(2)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.actions}>
              {openedToken && (
                <Button onPress={() => download({ ...opened, holdToken: openedToken })} variant="secondary">
                  Save as PDF
                </Button>
              )}
              <Button onPress={() => { setOpened(null); setOpenedToken(null); }}>Close</Button>
            </View>
          </Card>
        )}

        {/* Buy */}
        <Card style={styles.section}>
          <Text style={styles.label}>Buy a ticket</Text>
          <Text style={[styles.muted, { marginBottom: 12 }]}>
            Locks money from your wallet so you can ride with no internet. Unused value comes back
            when it expires or you release it. You can hold one ticket at a time.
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
              {buy.isPending
                ? "Buying…"
                : hasActive
                  ? "You already have an active ticket"
                  : canBuy
                    ? `Buy NPR ${amount} ticket`
                    : "Not enough balance"}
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
              <Pressable key={t.holdId} onPress={() => void openTicket(t)}>
                <View style={styles.row}>
                  <View>
                    <Text style={styles.ticketTitle}>NPR {t.remainingAmount.toFixed(2)} left</Text>
                    <Text style={styles.muted}>
                      of NPR {t.lockedAmount.toFixed(2)} · to {formatDate(t.expiresAt)}
                    </Text>
                  </View>
                  <Pressable onPress={() => confirmRelease(t)} disabled={cancel.isPending}>
                    <Text style={{ color: colors.error, fontWeight: "600", fontSize: 13 }}>Release</Text>
                  </Pressable>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${Math.min(100, used * 100)}%` }]} />
                </View>
              </Pressable>
            );
          })}
        </Card>

        {/* History */}
        {past.length > 0 && (
          <Card style={styles.section}>
            <Text style={styles.label}>Finished</Text>
            {past.slice(0, 10).map((t) => (
              <Pressable key={t.holdId} style={styles.row} onPress={() => void openTicket(t)}>
                <Text style={styles.muted}>
                  NPR {t.lockedAmount.toFixed(2)} · spent {t.settledAmount.toFixed(2)}
                </Text>
                <Text style={styles.muted}>{t.status.toLowerCase()}</Text>
              </Pressable>
            ))}
          </Card>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
