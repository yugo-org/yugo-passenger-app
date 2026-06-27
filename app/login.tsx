import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAppStore } from "@/lib/store";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";

export default function LoginScreen() {
  const colors = useColors();
  const router = useRouter();
  const { setUser } = useAppStore();
  const { width } = useWindowDimensions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isSmallScreen = width < 480;

  const mockUsers = [
    {
      id: "1",
      name: "Ramesh Poudel",
      email: "ramesh@yugo.com",
      phone: "+977-9841234567",
      balance: 1250,
      fareType: "Regular" as const,
      totalTrips: 45,
      totalSpent: 2250,
      totalDistance: 450,
      avatar: { initials: "RP", backgroundColor: "#7C3AED" },
    },
    {
      id: "2",
      name: "Priya Sharma",
      email: "priya@yugo.com",
      phone: "+977-9842345678",
      balance: 850,
      fareType: "Student" as const,
      totalTrips: 28,
      totalSpent: 1400,
      totalDistance: 280,
      avatar: { initials: "PS", backgroundColor: "#7C3AED" },
    },
  ];

  const handleLogin = async () => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Mock authentication
    const user = mockUsers.find(u => u.email === email);
    if (user) {
      setUser(user);
      setLoading(false);
      router.replace("/(tabs)");
    } else {
      setLoading(false);
      alert("Invalid credentials. Try:\nramesh@yugo.com or priya@yugo.com");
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
    demoContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: isSmallScreen ? 12 : 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    demoTitle: {
      fontSize: isSmallScreen ? 12 : 13,
      fontWeight: "600",
      color: colors.foreground,
      marginBottom: 8,
    },
    demoButton: {
      backgroundColor: colors.background,
      borderRadius: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    demoButtonText: {
      fontSize: isSmallScreen ? 11 : 12,
      fontWeight: "500",
      color: colors.primary,
      textAlign: "center",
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
            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <MaterialIcons 
                  name="email" 
                  size={20} 
                  color={colors.muted} 
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.muted}
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                  keyboardType="email-address"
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

          {/* Demo Credentials */}
          <View style={styles.demoContainer}>
            <Text style={styles.demoTitle}>Demo Accounts:</Text>
            {mockUsers.map((user, idx) => (
              <Pressable
                key={idx}
                style={styles.demoButton}
                onPress={() => {
                  setEmail(user.email);
                  setPassword("demo");
                }}
              >
                <Text style={styles.demoButtonText}>
                  {user.name} ({user.fareType})
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Footer */}
          <Pressable onPress={() => router.push("/signup")}>
            <Text style={styles.footerText}>
              Don't have an account?{" "}
              <Text style={styles.footerLink}>Sign up</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
