import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";
import type { TransactionSummary, TransactionType } from "@/lib/api/types";

const TYPE_LABELS: Record<TransactionType, string> = {
  TOPUP: "Top up",
  FARE: "Bus fare",
  REFUND: "Refund",
  ADJUSTMENT: "Adjustment",
};

export function isCredit(transaction: TransactionSummary): boolean {
  if (transaction.type === "FARE") return false;
  if (transaction.type === "TOPUP" || transaction.type === "REFUND") return true;
  return transaction.amount >= 0;
}

interface TransactionRowProps {
  transaction: TransactionSummary;
  onPress?: () => void;
}

export function TransactionRow({ transaction, onPress }: TransactionRowProps) {
  const colors = useColors();
  const credit = isCredit(transaction);
  const isPending = transaction.status === "PENDING";
  const isFailed = transaction.status === "FAILED" || transaction.status === "CANCELLED";

  const iconColor = transaction.type === "FARE" ? colors.primary : colors.success;
  const amountColor = isFailed ? colors.muted : credit ? colors.success : colors.error;

  const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10 },
    icon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: `${iconColor}1A`,
    },
    info: { flex: 1, minWidth: 0 },
    label: { fontSize: 13, fontWeight: "600", color: colors.foreground },
    metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
    date: { fontSize: 11, color: colors.muted },
    statusPill: {
      fontSize: 10,
      fontWeight: "700",
      color: isFailed ? colors.error : colors.warning,
    },
    amount: { fontSize: 13, fontWeight: "700", color: amountColor },
  });

  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <View style={styles.icon}>
        <MaterialIcons
          name={transaction.type === "FARE" ? "directions-bus" : "arrow-upward"}
          size={18}
          color={iconColor}
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.label} numberOfLines={1} ellipsizeMode="tail">
          {TYPE_LABELS[transaction.type]}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.date}>{new Date(transaction.createdAt).toLocaleDateString()}</Text>
          {(isPending || isFailed) && (
            <Text style={styles.statusPill}>{isPending ? "Pending" : "Failed"}</Text>
          )}
        </View>
      </View>
      <Text style={styles.amount}>
        {isFailed ? "" : credit ? "+" : "-"}NPR {Math.abs(Number(transaction.amount)).toFixed(2)}
      </Text>
    </Pressable>
  );
}
