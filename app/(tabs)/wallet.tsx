import { View, Text, ScrollView, Pressable, StyleSheet, Modal } from "react-native";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useColors } from "@/hooks/use-colors";
import { useAppStore } from "@/lib/store";
import { MOCK_TRANSACTIONS, TOP_UP_AMOUNTS } from "@/constants/mock-data";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

export default function WalletScreen() {
  const colors = useColors();
  const { user, topUpBalance } = useAppStore();
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<"all" | "trips" | "topups">("all");

  if (!user) {
    return (
      <ScreenContainer>
        <Text style={{ color: colors.foreground }}>Loading...</Text>
      </ScreenContainer>
    );
  }

  const filteredTransactions = MOCK_TRANSACTIONS.filter((t: any) => {
    if (filterType === "trips") return t.type === "trip";
    if (filterType === "topups") return t.type === "topup";
    return true;
  });

  const handleTopUp = (amount: number) => {
    if (amount && amount > 0) {
      topUpBalance(amount);
      setShowTopUpModal(false);
      setSelectedAmount(null);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    walletCard: {
      borderRadius: 20,
      padding: 24,
      marginHorizontal: 16,
      marginBottom: 24,
      marginTop: 16,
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
      alignItems: "center",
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
      paddingHorizontal: 16,
      marginBottom: 16,
    },
    filterPill: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: "transparent",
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
      marginHorizontal: 16,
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
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 24,
      paddingBottom: 40,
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
      flex: 0.48,
      alignItems: "center",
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
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Wallet Card */}
        <LinearGradient
          colors={[colors.primary, colors.muted]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.walletCard}
        >
          <View style={styles.walletCardContent}>
            <Text style={styles.walletBalance}>NPR {user.balance.toFixed(2)}</Text>
            <View style={styles.accountTypeBadge}>
              <Text style={styles.accountTypeText}>{user.fareType}</Text>
            </View>
            <View style={styles.walletButtons}>
              <Pressable
                style={[styles.walletButton, styles.topUpButton]}
                onPress={() => setShowTopUpModal(true)}
              >
                <Text style={styles.topUpButtonText}>Top Up</Text>
              </Pressable>
              <Pressable style={[styles.walletButton, styles.sendButton]}>
                <Text style={styles.sendButtonText}>Send</Text>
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
        {filteredTransactions.map((transaction: any) => (
          <View key={transaction.id} style={styles.transactionRow}>
            <View
              style={[
                styles.transactionIcon,
                {
                  backgroundColor:
                    transaction.type === "trip" ? colors.primary : colors.success,
                },
              ]}
            >
              <MaterialIcons
                name={transaction.type === "trip" ? "directions-bus" : "arrow-upward"}
                size={20}
                color={colors.background}
              />
            </View>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionLabel}>{transaction.label}</Text>
              <Text style={styles.transactionDate}>
                {transaction.date.toLocaleDateString()}
              </Text>
            </View>
            <Text
              style={[
                styles.transactionAmount,
                transaction.amount > 0
                  ? styles.transactionAmountPositive
                  : styles.transactionAmountNegative,
              ]}
            >
              {transaction.amount > 0 ? "+" : ""}
              NPR {Math.abs(transaction.amount).toFixed(2)}
            </Text>
          </View>
        ))}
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
              {TOP_UP_AMOUNTS.map((amount: number) => (
                <Pressable
                  key={amount}
                  style={[
                    styles.amountPill,
                    selectedAmount === amount && styles.amountPillActive,
                  ]}
                  onPress={() => setSelectedAmount(amount)}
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

            <Button
              onPress={() => {
                if (selectedAmount) handleTopUp(selectedAmount);
              }}
              fullWidth
            >
              Proceed to Pay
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
      </Modal>
    </ScreenContainer>
  );
}
