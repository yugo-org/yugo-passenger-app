import { View, StyleSheet, ViewProps } from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  padding?: "sm" | "md" | "lg";
}

export function Card({ children, padding = "md", style, ...props }: CardProps) {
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

  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  );
}
