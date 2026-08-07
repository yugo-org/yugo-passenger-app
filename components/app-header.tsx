import type { ReactNode } from "react";
import { StyleSheet, Text, View, useWindowDimensions, type ViewStyle, type StyleProp } from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional right-aligned slot (e.g. avatar button). */
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Minimalist left-aligned screen header shared across tab screens.
 * Matches the ops app header rhythm: 16/24 horizontal padding,
 * marginTop 8, marginBottom 16/24.
 */
export function AppHeader({ title, subtitle, right, style }: AppHeaderProps) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 480;
  const horizontalPadding = isSmallScreen ? 16 : 24;

  const styles = StyleSheet.create({
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 16,
      marginBottom: isSmallScreen ? 16 : 24,
      paddingHorizontal: horizontalPadding,
    },
    title: {
      fontSize: isSmallScreen ? 20 : 24,
      fontWeight: "700",
      color: colors.foreground,
    },
    subtitle: {
      fontSize: isSmallScreen ? 11 : 12,
      color: colors.muted,
      marginTop: 4,
    },
  });

  return (
    <View style={[styles.header, style]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}
