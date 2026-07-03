import { Pressable, StyleSheet, View, ViewProps } from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  padding?: "sm" | "md" | "lg";
  /** When set, the card becomes tappable. */
  onPress?: () => void;
}

export function Card({ children, padding = "md", style, onPress, ...props }: CardProps) {
  const colors = useColors();

  const getPadding = () => {
    switch (padding) {
      case "sm":
        return 8;
      case "lg":
        return 20;
      default:
        return 12;
    }
  };

  const styles = StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: getPadding(),
    },
  });

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, style as never, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  );
}
