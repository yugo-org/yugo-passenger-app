import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/components/screen-container";
import { isCredit } from "@/components/transaction-row";
import { useColors } from "@/hooks/use-colors";
import { useTransaction } from "@/hooks/queries/use-wallet";

const TYPE_LABELS: Record<string, string> = {
  TOPUP: "Top up",
  FARE: "Bus fare",
  REFUND: "Refund",
  ADJUSTMENT: "Adjustment",
};

const STATUS_META: Record<string, { label: string; icon: keyof typeof MaterialIcons.glyphMap; tone: "success" | "warning" | "error" }> = {
  COMPLETED: { label: "Completed", icon: "check-circle", tone: "success" },
  PENDING: { label: "Pending", icon: "hourglass-top", tone: "warning" },
  FAILED: { label: "Failed", icon: "cancel", tone: "error" },
  REVERSED: { label: "Reversed", icon: "undo", tone: "warning" },
  CANCELLED: { label: "Cancelled", icon: "cancel", tone: "error" },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TransactionDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { transactionId } = useLocalSearchParams<{ transactionId: string }>();
  const { data: transaction, isLoading, isError } = useTransaction(transactionId ?? null);

  const meta = transaction ? STATUS_META[transaction.status] ?? STATUS_META.PENDING : null;
  const credit = transaction ? isCredit(transaction) : true;
  const toneColor = meta ? colors[meta.tone] : colors.warning;
  // Nothing actually moved on a failed/cancelled transaction — don't color the
  // amount like a completed credit/debit or it reads as money that moved.
  const settled = meta?.tone !== "error";
  const amountColor = !settled ? colors.muted : credit ? colors.success : colors.error;

  // Internal ids (wallet id, trip id used as reference) mean nothing to a rider —
  // only show a reference the passenger could actually quote to support.
  const reference =
    transaction?.referenceId && !UUID_RE.test(transaction.referenceId)
      ? transaction.referenceId
      : null;

  const rows: { label: string; value: string }[] = transaction
    ? [
        { label: "Type", value: TYPE_LABELS[transaction.type] ?? transaction.type },
        ...(reference ? [{ label: "Reference", value: reference }] : []),
        { label: "Created", value: formatDateTime(transaction.createdAt) },
        { label: "Updated", value: formatDateTime(transaction.updatedAt) },
        ...(transaction.externalId ? [{ label: "Payment ID", value: transaction.externalId }] : []),
      ]
    : [];

  const styles = StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, marginBottom: 16, paddingHorizontal: 16 },
    back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    center: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
    muted: { color: colors.muted, fontSize: 14 },

    hero: {
      marginHorizontal: 16,
      marginBottom: 16,
      borderRadius: 20,
      padding: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: `${toneColor}1A`,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
    },
    statusPillText: { color: toneColor, fontWeight: "700", fontSize: 12 },
    heroDate: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    amountLabel: { color: colors.muted, fontSize: 12, marginTop: 18, marginBottom: 4 },
    amountValue: { color: amountColor, fontSize: 34, fontWeight: "800" },

    table: {
      marginHorizontal: 16,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 16,
    },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14 },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
    rowLabel: { fontSize: 13, color: colors.muted },
    rowValue: { fontSize: 13, fontWeight: "600", color: colors.foreground, maxWidth: "60%", textAlign: "right" },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={styles.title}>Transaction</Text>
        </View>

        {isLoading && (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.muted}>Loading transaction…</Text>
          </View>
        )}

        {isError && !isLoading && (
          <View style={styles.center}>
            <MaterialIcons name="error-outline" size={40} color={colors.muted} />
            <Text style={styles.muted}>Could not load this transaction.</Text>
          </View>
        )}

        {transaction && meta && (
          <>
            <View style={styles.hero}>
              <View style={styles.heroTopRow}>
                <View style={styles.statusPill}>
                  <MaterialIcons name={meta.icon} size={14} color={toneColor} />
                  <Text style={styles.statusPillText}>{meta.label}</Text>
                </View>
                <Text style={styles.heroDate}>{formatDateTime(transaction.createdAt)}</Text>
              </View>
              <Text style={styles.amountLabel}>{TYPE_LABELS[transaction.type] ?? transaction.type}</Text>
              <Text style={styles.amountValue}>
                {settled ? (credit ? "+" : "-") : ""}NPR {Math.abs(Number(transaction.amount)).toFixed(2)}
              </Text>
            </View>

            <View style={styles.table}>
              {rows.map((row, i) => (
                <View key={row.label}>
                  <View style={styles.row}>
                    <Text style={styles.rowLabel}>{row.label}</Text>
                    <Text style={styles.rowValue} numberOfLines={1}>
                      {row.value}
                    </Text>
                  </View>
                  {i < rows.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
