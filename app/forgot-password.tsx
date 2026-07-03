import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, TextInput, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { requestPasswordReset, resetPassword } from "@/lib/api/services/auth.service";
import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";

type Phase = "request" | "reset";

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>("request");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isSmallScreen = width < 480;

  const handleSendCode = async () => {
    if (!phone.trim()) {
      Alert.alert("Missing Information", "Please enter your phone number.");
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(phone.trim());
      setPhase("reset");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to send reset code. Please try again.";
      Alert.alert("Request Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!code.trim()) {
      Alert.alert("Missing Information", "Please enter the reset code sent to your phone.");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Invalid Password", "Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Password Mismatch", "Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(phone.trim(), code.trim(), newPassword);
      Alert.alert("Password Reset", "Your password has been reset. Please log in with your new password.");
      router.replace("/login");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to reset password. Please try again.";
      Alert.alert("Reset Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    keyboardView: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: isSmallScreen ? 16 : 24,
      paddingVertical: 32,
    },
    header: {
      alignItems: "center",
      marginBottom: 32,
    },
    title: {
      fontSize: isSmallScreen ? 24 : 28,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: isSmallScreen ? 13 : 14,
      color: colors.muted,
      textAlign: "center",
    },
    formContainer: {
      marginBottom: 24,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: isSmallScreen ? 12 : 13,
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
      height: isSmallScreen ? 44 : 48,
    },
    inputIcon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      color: colors.foreground,
      fontSize: isSmallScreen ? 14 : 15,
      fontWeight: "500",
    },
    eyeIcon: {
      padding: 8,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      height: isSmallScreen ? 48 : 52,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      color: colors.background,
      fontSize: isSmallScreen ? 15 : 16,
      fontWeight: "700",
    },
    footerText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      textAlign: "center",
      marginTop: 16,
    },
    footerLink: {
      color: colors.primary,
      fontWeight: "600",
    },
  });

  return (
    <ScreenContainer containerClassName="bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Forgot Password</Text>
            <Text style={styles.subtitle}>
              {phase === "request"
                ? "Enter your phone number to receive a reset code"
                : "Enter the code sent to your phone and choose a new password"}
            </Text>
          </View>

          {phase === "request" ? (
            <View style={styles.formContainer}>
              {/* Phone Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <View style={styles.inputWrapper}>
                  <MaterialIcons
                    name="phone"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your phone number"
                    placeholderTextColor={colors.muted}
                    value={phone}
                    onChangeText={setPhone}
                    editable={!loading}
                    keyboardType="phone-pad"
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.formContainer}>
              {/* Code Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Reset Code</Text>
                <View style={styles.inputWrapper}>
                  <MaterialIcons
                    name="sms"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter the code"
                    placeholderTextColor={colors.muted}
                    value={code}
                    onChangeText={setCode}
                    editable={!loading}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              {/* New Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>New Password</Text>
                <View style={styles.inputWrapper}>
                  <MaterialIcons
                    name="lock"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="At least 6 characters"
                    placeholderTextColor={colors.muted}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    editable={!loading}
                    secureTextEntry={!showPassword}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <MaterialIcons
                      name={showPassword ? "visibility" : "visibility-off"}
                      size={20}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>
              </View>

              {/* Confirm Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm New Password</Text>
                <View style={styles.inputWrapper}>
                  <MaterialIcons
                    name="lock"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm your new password"
                    placeholderTextColor={colors.muted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    editable={!loading}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeIcon}
                  >
                    <MaterialIcons
                      name={showConfirmPassword ? "visibility" : "visibility-off"}
                      size={20}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          {/* Submit Button */}
          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={phase === "request" ? handleSendCode : handleResetPassword}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading
                ? "Please wait..."
                : phase === "request"
                  ? "Send Reset Code"
                  : "Reset Password"}
            </Text>
          </Pressable>

          {/* Back to Login */}
          <Pressable onPress={() => router.replace("/login")}>
            <Text style={styles.footerText}>
              Remembered your password?{" "}
              <Text style={styles.footerLink}>Back to Login</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
