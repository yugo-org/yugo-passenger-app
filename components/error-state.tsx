import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { useColors } from "@/hooks/use-colors";

export interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shown when a query fails. Without it an outage renders as an empty list,
 * which reads as "you have no data" rather than "we could not reach the server".
 */
export function ErrorState({ message = "Could not load this right now.", onRetry, style }: ErrorStateProps) {
  const colors = useColors();

  const styles = StyleSheet.create({
    container: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 24,
      gap: 10,
    },
    text: { fontSize: 13, color: colors.muted, textAlign: "center" },
  });

  return (
    <View style={[styles.container, style]}>
      <MaterialIcons name="error-outline" size={40} color={colors.muted} />
      <Text style={styles.text}>{message}</Text>
      <Button onPress={onRetry} variant="secondary">
        Retry
      </Button>
    </View>
  );
}
