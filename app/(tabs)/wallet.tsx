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
import { useRouter, type Href } from "expo-router";
import { AppHeader } from "@/components/app-header";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { TransactionRow } from "@/components/transaction-row";
import { ErrorState } from "@/components/error-state";
import { useColors } from "@/hooks/use-colors";
import { useWalletBalance, useTransactions, useTopUp } from "@/hooks/queries/use-wallet";
import { TOP_UP_AMOUNTS } from "@/constants/const";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";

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
  const router = useRouter();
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
      // Deep link the webhook redirects back to; openAuthSessionAsync closes the
      // in-app browser when it sees this URL, returning the user to the app.
      const returnUrl = Linking.createURL("wallet-result");
      const result = await topUp.mutateAsync({ amount, idempotencyKey, returnUrl });
      setShowTopUpModal(false);
      setSelectedAmount(null);
      if (result.paymentUrl) {
        await WebBrowser.openAuthSessionAsync(result.paymentUrl, returnUrl);
        // Whether completed or dismissed, pull the latest balance (webhook credits server-side).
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
      marginBottom: 20,
    },
    walletSubBalance: {
      fontSize: 12,
      color: "rgba(255,255,255,0.85)",
      marginTop: 4,
      marginBottom: 4,
    },
    balanceRetry: {
      color: colors.background,
      fontWeight: "700",
      fontSize: 12,
      textDecorationLine: "underline",
      marginTop: -12,
      marginBottom: 20,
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
    transactionsList: {
      marginHorizontal: horizontalPadding,
      marginBottom: 8,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    transactionDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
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
            ) : balanceQuery.isError ? (
              <Pressable onPress={() => void balanceQuery.refetch()} accessibilityRole="button">
                <Text style={styles.walletBalance}>NPR --.--</Text>
                <Text style={styles.balanceRetry}>Balance unavailable · Retry</Text>
              </Pressable>
            ) : (
              <>
                <Text style={styles.walletBalance}>
                  NPR {Number(balanceQuery.data?.balance ?? 0).toFixed(2)}
                </Text>
                {/*
                  The headline is the whole balance, but a ticket locks part of it. Showing
                  only the total makes "not enough balance" look like a bug when the money
                  is visibly there.
                */}
                {Number(balanceQuery.data?.lockedBalance ?? 0) > 0 && (
                  <Text style={styles.walletSubBalance}>
                    NPR {Number(balanceQuery.data?.availableBalance ?? 0).toFixed(2)} to spend ·
                    NPR {Number(balanceQuery.data?.lockedBalance ?? 0).toFixed(2)} locked in a ticket
                  </Text>
                )}
              </>
            )}
            <View style={styles.walletButtons}>
              <Pressable
                style={[styles.walletButton, styles.topUpButton, { flex: 1 }]}
                onPress={() => setShowTopUpModal(true)}
                accessibilityRole="button"
              >
                <Text style={styles.topUpButtonText}>Top Up</Text>
              </Pressable>
              <Pressable
                style={[styles.walletButton, styles.sendButton, { flex: 1 }]}
                onPress={() => router.push("/tickets" as Href)}
                accessibilityRole="button"
              >
                <Text style={styles.sendButtonText}>Travel Ticket</Text>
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
        ) : transactionsQuery.isError ? (
          <ErrorState
            message="Could not load your transactions."
            onRetry={() => void transactionsQuery.refetch()}
          />
        ) : filteredTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name="receipt-long" size={48} color={colors.muted} />
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptyHint}>
              Top up your wallet or take a trip to see activity here
            </Text>
          </View>
        ) : (
          <View style={styles.transactionsList}>
            {filteredTransactions.map((transaction, i) => (
              <View key={transaction.id}>
                <TransactionRow
                  transaction={transaction}
                  onPress={() => router.push(`/transaction/${transaction.id}` as Href)}
                />
                {i < filteredTransactions.length - 1 && <View style={styles.transactionDivider} />}
              </View>
            ))}
          </View>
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
