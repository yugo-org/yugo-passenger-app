import { View, TextInput as RNTextInput, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { MaterialIcons } from "@expo/vector-icons";

export interface TextInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  icon?: string;
  secureTextEntry?: boolean;
}

export function TextInput({
  label,
  placeholder,
  value,
  onChangeText,
  onFocus,
  icon,
  secureTextEntry = false,
}: TextInputProps) {
  const colors = useColors();

  const styles = StyleSheet.create({
    container: {
      marginBottom: 16,
    },
    label: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 8,
    },
    inputWrapper: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 12,
    },
    icon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "System",
    },
  });

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.inputWrapper}>
        {icon && (
          <MaterialIcons
            name={icon as any}
            size={20}
            color={colors.muted}
            style={styles.icon}
          />
        )}
        <RNTextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          secureTextEntry={secureTextEntry}
        />
      </View>
    </View>
  );
}
