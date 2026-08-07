import { forwardRef } from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useColors } from "@/hooks/use-colors";

export const NEPAL_PHONE_PREFIX = "+977";

/** National number: 10 digits, starting with 97 or 98 (NTC/Ncell mobile ranges). */
export function isValidNepalPhone(digits: string): boolean {
  return /^(97|98)\d{8}$/.test(digits);
}

interface PhoneInputProps extends Pick<TextInputProps, "editable" | "returnKeyType" | "onSubmitEditing" | "submitBehavior"> {
  value: string;
  onChangeText: (digits: string) => void;
  error?: boolean;
}

/** National phone number entry with a fixed +977 prefix; value/onChangeText carry only the 10 local digits. */
export const PhoneInput = forwardRef<TextInput, PhoneInputProps>(function PhoneInput(
  { value, onChangeText, error, ...inputProps },
  ref,
) {
  const colors = useColors();
  const styles = StyleSheet.create({
    wrapper: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: error ? colors.error : colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      height: 52,
    },
    icon: { marginRight: 8 },
    prefix: { fontSize: 15, fontWeight: "600", color: colors.foreground, marginRight: 6 },
    input: { flex: 1, fontSize: 15, color: colors.foreground, height: "100%" },
  });

  return (
    <View style={styles.wrapper}>
      <MaterialIcons name="phone" size={20} color={colors.muted} style={styles.icon} />
      <Text style={styles.prefix}>{NEPAL_PHONE_PREFIX}</Text>
      <TextInput
        ref={ref}
        style={styles.input}
        placeholder="98xxxxxxxx"
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, "").slice(0, 10))}
        keyboardType="phone-pad"
        autoCapitalize="none"
        autoComplete="tel-national"
        textContentType="telephoneNumber"
        maxLength={10}
        {...inputProps}
      />
    </View>
  );
});
