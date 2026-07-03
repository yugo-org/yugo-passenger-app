import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, TextInput, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";

export default function LoginScreen() {
  const colors = useColors();
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const { width } = useWindowDimensions();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isSmallScreen = width < 480;

  const handleLogin = async () => {
    if (!phone.trim() || !password) {
      Alert.alert("Missing Information", "Please enter your phone number and password.");
      return;
    }

    setLoading(true);
    try {
      await login({ phone: phone.trim(), password });
      router.replace("/(tabs)");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed. Please try again.";
      Alert.alert("Login Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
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
    loginButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      height: isSmallScreen ? 48 : 52,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    loginButtonDisabled: {
      opacity: 0.6,
    },
    loginButtonText: {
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
    forgotPasswordLink: {
      alignSelf: "flex-end",
      marginBottom: 16,
    },
    forgotPasswordText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.primary,
      fontWeight: "600",
    },
    loadingText: {
      color: colors.background,
      fontSize: isSmallScreen ? 14 : 15,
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
            <View style={styles.logoContainer}>
              <Text style={styles.logo}>🚌</Text>
            </View>
            <Text style={styles.title}>Yugo</Text>
            <Text style={styles.subtitle}>Smart Bus Transit Payment</Text>
          </View>

          {/* Login Form */}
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

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputWrapper}>
                <MaterialIcons 
                  name="lock" 
                  size={20} 
                  color={colors.muted} 
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.muted}
                  value={password}
                  onChangeText={setPassword}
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

            {/* Forgot Password Link */}
            <Pressable
              style={styles.forgotPasswordLink}
              onPress={() => router.push("/forgot-password")}
            >
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </Pressable>
          </View>

          {/* Login Button */}
          <Pressable
            style={[styles.loginButton, loading && styles.loginButtonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <Text style={styles.loadingText}>Logging in...</Text>
            ) : (
              <Text style={styles.loginButtonText}>Login</Text>
            )}
          </Pressable>

          {/* Footer */}
          <Pressable onPress={() => router.push("/signup")}>
            <Text style={styles.footerText}>
              Don&apos;t have an account?{" "}
              <Text style={styles.footerLink}>Sign up</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
