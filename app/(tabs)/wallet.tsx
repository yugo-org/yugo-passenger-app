import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Modal,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
} from "react-native";
import { showAlert } from "@/lib/alert";
import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { useColors } from "@/hooks/use-colors";
import { useWalletBalance, useTransactions, useTopUp } from "@/hooks/queries/use-wallet";
import { TOP_UP_AMOUNTS } from "@/constants/const";
import type { TransactionSummary, TransactionType } from "@/lib/api/types";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";

const TYPE_LABELS: Record<TransactionType, string> = {
  TOPUP: "Top up",
  FARE: "Bus fare",
  REFUND: "Refund",
  ADJUSTMENT: "Adjustment",
};

function isCredit(transaction: TransactionSummary): boolean {
  if (transaction.type === "FARE") return false;
  if (transaction.type === "TOPUP" || transaction.type === "REFUND") return true;
  return transaction.amount >= 0;
}

// Idempotency-Key must be a valid UUID (backend stores it in a UUID column).
function uuidv4(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function WalletScreen() {
  const colors = useColors();
  const balanceQuery = useWalletBalance();
  const transactionsQuery = useTransactions();
  const topUp = useTopUp();
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<"all" | "trips" | "topups">("all");
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();

  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([balanceQuery.refetch(), transactionsQuery.refetch()]);
    setRefreshing(false);
  };

  const transactions = transactionsQuery.data?.content ?? [];
  const filteredTransactions = transactions.filter((t) => {
    if (filterType === "trips") return t.type === "FARE";
    if (filterType === "topups") return t.type === "TOPUP";
    return true;
  });

  const handleTopUp = async (amount: number) => {
    try {
      const idempotencyKey = uuidv4();
      const result = await topUp.mutateAsync({ amount, idempotencyKey });
      setShowTopUpModal(false);
      setSelectedAmount(null);
      if (result.paymentUrl) {
        await WebBrowser.openBrowserAsync(result.paymentUrl);
        await balanceQuery.refetch();
      }
    } catch (error) {
      showAlert(
        "Top up failed",
        error instanceof Error ? error.message : "Something went wrong. Please try again.",
      );
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    walletCard: {
      borderRadius: 20,
      padding: isSmallScreen ? 20 : 24,
      marginHorizontal: horizontalPadding,
      marginBottom: 24,
      overflow: "hidden",
    },
    walletCardContent: {
      zIndex: 1,
    },
    walletBalance: {
      fontSize: 32,
      fontWeight: "700",
      color: colors.background,
      marginBottom: 16,
    },
    accountTypeBadge: {
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      alignSelf: "flex-start",
      marginBottom: 16,
    },
    accountTypeText: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.primary,
    },
    walletButtons: {
      flexDirection: "row",
      gap: 12,
    },
    walletButton: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
    },
    topUpButton: {
      backgroundColor: colors.background,
      borderColor: colors.background,
    },
    sendButton: {
      backgroundColor: "transparent",
      borderColor: colors.background,
    },
    topUpButtonText: {
      color: colors.primary,
      fontWeight: "600",
      fontSize: 12,
    },
    sendButtonText: {
      color: colors.background,
      fontWeight: "600",
      fontSize: 12,
    },
    filterContainer: {
      flexDirection: "row",
      gap: 8,
      paddingHorizontal: horizontalPadding,
      marginBottom: 16,
    },
    filterPill: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: "transparent",
      justifyContent: "center",
    },
    filterPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterPillText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.foreground,
    },
    filterPillTextActive: {
      color: colors.background,
    },
    transactionRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 12,
      marginHorizontal: horizontalPadding,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    transactionIcon: {
      width: 40,
      height: 40,
      borderRadius: 8,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    transactionInfo: {
      flex: 1,
    },
    transactionLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 2,
    },
    transactionDate: {
      fontSize: 10,
      color: colors.muted,
    },
    transactionAmount: {
      fontSize: 12,
      fontWeight: "700",
      marginRight: 8,
    },
    transactionAmountPositive: {
      color: colors.success,
    },
    transactionAmountNegative: {
      color: colors.error,
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 48,
      paddingHorizontal: horizontalPadding,
    },
    emptyTitle: {
      fontSize: isSmallScreen ? 14 : 16,
      fontWeight: "600",
      color: colors.foreground,
      marginTop: 12,
      marginBottom: 4,
    },
    emptyHint: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      textAlign: "center",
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
    modalButtons: {
      gap: 12,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 16,
    },
    amountPills: {
      flexDirection: "row",
      gap: 8,
      flexWrap: "wrap",
      marginBottom: 24,
    },
    amountPill: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: "transparent",
      flexGrow: 1,
      flexBasis: isSmallScreen ? "45%" : "30%",
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    amountPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    amountPillText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.foreground,
    },
    amountPillTextActive: {
      color: colors.background,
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
        <AppHeader title="Wallet" subtitle="Balance and transactions" />

        {/* Wallet Card */}
        <LinearGradient
          colors={[colors.primary, colors.primaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.walletCard}
        >
          <View style={styles.walletCardContent}>
            {balanceQuery.isLoading ? (
              <Text style={styles.walletBalance}>NPR --.--</Text>
            ) : (
              <Text style={styles.walletBalance}>
                NPR {Number(balanceQuery.data?.balance ?? 0).toFixed(2)}
              </Text>
            )}
            <View style={styles.accountTypeBadge}>
              <Text style={styles.accountTypeText}>
                {balanceQuery.data?.currency ?? "NPR"} WALLET
              </Text>
            </View>
            <View style={styles.walletButtons}>
              <Pressable
                style={[styles.walletButton, styles.topUpButton, { flex: 1 }]}
                onPress={() => setShowTopUpModal(true)}
                accessibilityRole="button"
              >
                <Text style={styles.topUpButtonText}>Top Up</Text>
              </Pressable>
            </View>
          </View>
        </LinearGradient>

        {/* Filter Pills */}
        <View style={styles.filterContainer}>
          {(["all", "trips", "topups"] as const).map((type) => (
            <Pressable
              key={type}
              style={[
                styles.filterPill,
                filterType === type && styles.filterPillActive,
              ]}
              onPress={() => setFilterType(type)}
              hitSlop={{ top: 8, bottom: 8 }}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.filterPillText,
                  filterType === type && styles.filterPillTextActive,
                ]}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Transaction History */}
        {transactionsQuery.isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : filteredTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name="receipt-long" size={48} color={colors.muted} />
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptyHint}>
              Top up your wallet or take a trip to see activity here
            </Text>
          </View>
        ) : (
          filteredTransactions.map((transaction) => {
            const credit = isCredit(transaction);
            return (
              <View key={transaction.id} style={styles.transactionRow}>
                <View
                  style={[
                    styles.transactionIcon,
                    {
                      backgroundColor:
                        transaction.type === "FARE" ? colors.primary : colors.success,
                    },
                  ]}
                >
                  <MaterialIcons
                    name={transaction.type === "FARE" ? "directions-bus" : "arrow-upward"}
                    size={20}
                    color={colors.background}
                  />
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionLabel} numberOfLines={1} ellipsizeMode="tail">
                    {TYPE_LABELS[transaction.type]}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {new Date(transaction.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.transactionAmount,
                    credit
                      ? styles.transactionAmountPositive
                      : styles.transactionAmountNegative,
                  ]}
                >
                  {credit ? "+" : "-"}
                  NPR {Math.abs(Number(transaction.amount)).toFixed(2)}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Top Up Modal */}
      <Modal
        visible={showTopUpModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTopUpModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Amount</Text>

            {/* Amount Pills */}
            <View style={styles.amountPills}>
              {TOP_UP_AMOUNTS.map((amount) => (
                <Pressable
                  key={amount}
                  style={[
                    styles.amountPill,
                    selectedAmount === amount && styles.amountPillActive,
                  ]}
                  onPress={() => setSelectedAmount(amount)}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.amountPillText,
                      selectedAmount === amount && styles.amountPillTextActive,
                    ]}
                  >
                    NPR {amount}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <Button
                onPress={() => {
                  if (selectedAmount) void handleTopUp(selectedAmount);
                }}
                disabled={!selectedAmount || topUp.isPending}
                fullWidth
              >
                {topUp.isPending ? "Processing..." : "Proceed to Pay"}
              </Button>
              <Button
                onPress={() => setShowTopUpModal(false)}
                variant="secondary"
                fullWidth
              >
                Cancel
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
