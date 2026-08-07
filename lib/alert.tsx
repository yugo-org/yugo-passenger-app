import { useEffect, useState } from "react";
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface AlertButton {
  text?: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
}

interface AlertState {
  title: string;
  message?: string;
  buttons: AlertButton[];
}

let listener: ((state: AlertState | null) => void) | null = null;

/**
 * Cross-platform alert/confirm. react-native-web's Alert.alert is a no-op
 * (does nothing at all), so on web this shows an in-app modal styled to
 * match the app instead of a raw window.alert/confirm browser dialog.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== "web") {
    Alert.alert(title, message, buttons);
    return;
  }
  listener?.({ title, message, buttons: buttons && buttons.length > 0 ? buttons : [{ text: "OK" }] });
}

/** Mount once near the app root. Renders the web fallback modal for showAlert(). */
export function AlertHost() {
  const colors = useColors();
  const [state, setState] = useState<AlertState | null>(null);

  useEffect(() => {
    listener = setState;
    return () => {
      listener = null;
    };
  }, []);

  if (Platform.OS !== "web") return null;

  const dismiss = (button: AlertButton) => {
    setState(null);
    button.onPress?.();
  };

  const styles = StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.4)",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    card: {
      width: "100%",
      maxWidth: 340,
      borderRadius: 16,
      backgroundColor: colors.background,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    title: { fontSize: 16, fontWeight: "700", color: colors.foreground, marginBottom: 6 },
    message: { fontSize: 13, color: colors.muted, lineHeight: 19 },
    buttonRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 20 },
    button: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10 },
    buttonText: { fontSize: 14, fontWeight: "600" },
  });

  return (
    <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => setState(null)}>
      <View style={styles.backdrop}>
        {state && (
          <View style={styles.card}>
            <Text style={styles.title}>{state.title}</Text>
            {state.message ? <Text style={styles.message}>{state.message}</Text> : null}
            <View style={styles.buttonRow}>
              {state.buttons.map((button, i) => {
                const isDestructive = button.style === "destructive";
                const isCancel = button.style === "cancel";
                return (
                  <Pressable
                    key={button.text ?? i}
                    style={[styles.button, isCancel && { backgroundColor: colors.surface }]}
                    onPress={() => dismiss(button)}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        { color: isDestructive ? colors.error : isCancel ? colors.muted : colors.primary },
                      ]}
                    >
                      {button.text ?? "OK"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
