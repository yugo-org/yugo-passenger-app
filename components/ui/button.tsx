import { Pressable, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface ButtonProps {
  onPress?: () => void;
  children: React.ReactNode;
  fullWidth?: boolean;
  variant?: "primary" | "secondary" | "success" | "error";
  disabled?: boolean;
}

export function Button({
  onPress,
  children,
  fullWidth = false,
  variant = "primary",
  disabled = false,
}: ButtonProps) {
  const colors = useColors();

  const getBackgroundColor = () => {
    switch (variant) {
      case "secondary":
        return colors.surface;
      case "success":
        return colors.success;
      case "error":
        return colors.error;
      default:
        return colors.primary;
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case "secondary":
        return colors.foreground;
      default:
        return colors.background;
    }
  };

  const styles = StyleSheet.create({
    button: {
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 12,
      backgroundColor: getBackgroundColor(),
      justifyContent: "center",
      alignItems: "center",
      opacity: disabled ? 0.5 : 1,
    },
    buttonFullWidth: {
      width: "100%",
    },
    text: {
      fontSize: 14,
      fontWeight: "600",
      color: getTextColor(),
    },
  });

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        fullWidth && styles.buttonFullWidth,
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={styles.text}>{children}</Text>
    </Pressable>
  );
}
