import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";
import { LOW_BALANCE_NPR } from "@/constants/const";
import type { WalletBalance } from "@/lib/api/types";

export interface LowBalanceWarningProps {
  wallet: WalletBalance | undefined;
  style?: StyleProp<ViewStyle>;
}

/**
 * Running out of balance mid-route strands the rider — warn before they board,
 * not at the tap-out that fails. Locked ticket value can't pay a fare, so the
 * available balance is what matters here.
 */
export function LowBalanceWarning({ wallet, style }: LowBalanceWarningProps) {
  const colors = useColors();
  const router = useRouter();

  const styles = StyleSheet.create({
    banner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.warning,
      backgroundColor: colors.surface,
    },
    text: { flex: 1, fontSize: 12, color: colors.foreground },
    action: { fontSize: 12, fontWeight: "700", color: colors.primary },
  });

  if (!wallet) return null;
  const available = Number(wallet.availableBalance ?? wallet.balance);
  const locked = Number(wallet.lockedBalance ?? 0);
  if (available >= LOW_BALANCE_NPR) return null;

  // Money sitting in a ticket looks identical to no money at all unless we say so —
  // "top up" is the wrong advice when the rider already has funds, just locked.
  const lockedIsTheReason = locked > 0;

  return (
    <View style={[styles.banner, style]}>
      <MaterialIcons name="warning-amber" size={20} color={colors.warning} />
      <Text style={styles.text}>
        {lockedIsTheReason
          ? `NPR ${locked.toFixed(2)} is locked in a travel ticket, leaving NPR ${available.toFixed(2)} to spend. Your ticket pays your fare, or release it to free the money.`
          : `Low balance: NPR ${available.toFixed(2)}. Top up before you board so you are not stranded mid-route.`}
      </Text>
      <Pressable
        onPress={() => router.push(lockedIsTheReason ? ("/tickets" as never) : "/(tabs)/wallet")}
        hitSlop={8}
        accessibilityRole="button"
      >
        <Text style={styles.action}>{lockedIsTheReason ? "Ticket" : "Top up"}</Text>
      </Pressable>
    </View>
  );
}
