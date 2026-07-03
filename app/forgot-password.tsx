import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { BrandLogo } from "@/components/brand-logo";
import { useColors } from "@/hooks/use-colors";
import { requestPasswordReset, resetPassword } from "@/lib/api/services/auth.service";
import { MaterialIcons } from "@expo/vector-icons";
import { useRef, useState } from "react";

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
  const [errors, setErrors] = useState<Record<string, string>>({});

  const newPasswordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const isSmallScreen = width < 480;

  const handleSendCode = async () => {
    if (!phone.trim()) {
      setErrors({ phone: "Phone number is required" });
      return;
    }
    setErrors({});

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
    const newErrors: Record<string, string> = {};
    if (!code.trim()) newErrors.code = "Enter the reset code sent to your phone";
    if (newPassword.length < 6) newErrors.newPassword = "Password must be at least 6 characters";
    if (newPassword !== confirmPassword) newErrors.confirmPassword = "Passwords do not match";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});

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
      paddingVertical: 24,
    },
    header: {
      alignItems: "center",
      marginBottom: 32,
    },
    logoContainer: {
      width: isSmallScreen ? 60 : 80,
      height: isSmallScreen ? 60 : 80,
      borderRadius: isSmallScreen ? 30 : 40,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    logo: {
      fontSize: isSmallScreen ? 32 : 40,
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
      minHeight: isSmallScreen ? 44 : 48,
    },
    inputWrapperError: {
      borderColor: colors.error,
    },
    inputIcon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      color: colors.foreground,
      fontSize: isSmallScreen ? 14 : 15,
      fontWeight: "500",
      paddingVertical: 10,
    },
    eyeIcon: {
      padding: 12,
      marginRight: -12,
      justifyContent: "center",
      alignItems: "center",
    },
    errorText: {
      fontSize: isSmallScreen ? 11 : 12,
      color: colors.error,
      marginTop: 4,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      minHeight: isSmallScreen ? 48 : 52,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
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
      paddingVertical: 12,
      marginTop: 4,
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
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <BrandLogo width={140} style={{ marginBottom: 16 }} />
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
                <View style={[styles.inputWrapper, errors.phone ? styles.inputWrapperError : null]}>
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
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    returnKeyType="done"
                    onSubmitEditing={handleSendCode}
                  />
                </View>
                {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}
              </View>
            </View>
          ) : (
            <View style={styles.formContainer}>
              {/* Code Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Reset Code</Text>
                <View style={[styles.inputWrapper, errors.code ? styles.inputWrapperError : null]}>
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
                    autoCapitalize="none"
                    autoComplete="one-time-code"
                    textContentType="oneTimeCode"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => newPasswordRef.current?.focus()}
                  />
                </View>
                {errors.code ? <Text style={styles.errorText}>{errors.code}</Text> : null}
              </View>

              {/* New Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>New Password</Text>
                <View style={[styles.inputWrapper, errors.newPassword ? styles.inputWrapperError : null]}>
                  <MaterialIcons
                    name="lock"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    ref={newPasswordRef}
                    style={styles.input}
                    placeholder="At least 6 characters"
                    placeholderTextColor={colors.muted}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    editable={!loading}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                  >
                    <MaterialIcons
                      name={showPassword ? "visibility" : "visibility-off"}
                      size={20}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>
                {errors.newPassword ? <Text style={styles.errorText}>{errors.newPassword}</Text> : null}
              </View>

              {/* Confirm Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm New Password</Text>
                <View style={[styles.inputWrapper, errors.confirmPassword ? styles.inputWrapperError : null]}>
                  <MaterialIcons
                    name="lock"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    ref={confirmPasswordRef}
                    style={styles.input}
                    placeholder="Confirm your new password"
                    placeholderTextColor={colors.muted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    editable={!loading}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                    returnKeyType="done"
                    onSubmitEditing={handleResetPassword}
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeIcon}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    <MaterialIcons
                      name={showConfirmPassword ? "visibility" : "visibility-off"}
                      size={20}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>
                {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
              </View>
            </View>
          )}

          {/* Submit Button */}
          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={phase === "request" ? handleSendCode : handleResetPassword}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator size="small" color={colors.background} />
                <Text style={styles.buttonText}>Please wait...</Text>
              </>
            ) : (
              <Text style={styles.buttonText}>
                {phase === "request" ? "Send Reset Code" : "Reset Password"}
              </Text>
            )}
          </Pressable>

          {/* Back to Login */}
          <Pressable onPress={() => router.replace("/login")} hitSlop={8}>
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
