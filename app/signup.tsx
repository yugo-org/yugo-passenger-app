import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, TextInput, KeyboardAvoidingView, Platform, Modal } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAppStore } from "@/lib/store";
import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";

type SignUpStep = "email" | "password" | "profile" | "verification" | "complete";

export default function SignUpScreen() {
  const colors = useColors();
  const router = useRouter();
  const { setUser } = useAppStore();
  const { width } = useWindowDimensions();
  const [step, setStep] = useState<SignUpStep>("email");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form data
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [fareType, setFareType] = useState<"Student" | "Regular" | "Senior">("Regular");
  const [verificationCode, setVerificationCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isSmallScreen = width < 480;

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const handleEmailNext = () => {
    const newErrors: Record<string, string> = {};
    if (!email) newErrors.email = "Email is required";
    else if (!validateEmail(email)) newErrors.email = "Invalid email format";
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setStep("password");
  };

  const handlePasswordNext = () => {
    const newErrors: Record<string, string> = {};
    if (!password) newErrors.password = "Password is required";
    else if (!validatePassword(password)) newErrors.password = "Password must be at least 6 characters";
    if (!confirmPassword) newErrors.confirmPassword = "Please confirm your password";
    else if (password !== confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setStep("profile");
  };

  const handleProfileNext = () => {
    const newErrors: Record<string, string> = {};
    if (!fullName) newErrors.fullName = "Full name is required";
    if (!phone) newErrors.phone = "Phone number is required";
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    setStep("verification");
  };

  const handleVerification = async () => {
    if (!verificationCode || verificationCode.length !== 4) {
      setErrors({ verification: "Please enter a valid 4-digit code" });
      return;
    }
    
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoading(false);
    setStep("complete");
  };

  const handleCompleteSignUp = async () => {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Create new user
    const newUser = {
      id: Math.random().toString(),
      name: fullName,
      email,
      phone,
      balance: 0,
      fareType: fareType as "Student" | "Regular" | "Senior",
      totalTrips: 0,
      totalSpent: 0,
      totalDistance: 0,
      avatar: {
        initials: fullName.split(" ").map(n => n[0]).join("").toUpperCase(),
        backgroundColor: "#7C3AED",
      },
    };
    
    setUser(newUser);
    setLoading(false);
    router.replace("/(tabs)");
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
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
    stepIndicator: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginBottom: 24,
    },
    stepDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.border,
    },
    stepDotActive: {
      backgroundColor: colors.primary,
      width: 24,
    },
    title: {
      fontSize: isSmallScreen ? 22 : 26,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 8,
      textAlign: "center",
    },
    subtitle: {
      fontSize: isSmallScreen ? 12 : 13,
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
    },
    eyeIcon: {
      padding: 8,
    },
    errorText: {
      fontSize: isSmallScreen ? 11 : 12,
      color: colors.error,
      marginTop: 4,
    },
    fareTypeContainer: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 16,
    },
    fareTypeButton: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: "center",
    },
    fareTypeButtonActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    fareTypeText: {
      fontSize: isSmallScreen ? 11 : 12,
      fontWeight: "600",
      color: colors.foreground,
    },
    fareTypeTextActive: {
      color: colors.background,
    },
    verificationContainer: {
      alignItems: "center",
      marginBottom: 24,
    },
    verificationText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      textAlign: "center",
      marginBottom: 16,
    },
    codeInputContainer: {
      flexDirection: "row",
      gap: 8,
      justifyContent: "center",
      marginBottom: 16,
    },
    codeInput: {
      width: isSmallScreen ? 40 : 48,
      height: isSmallScreen ? 40 : 48,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      textAlign: "center",
      fontSize: isSmallScreen ? 16 : 18,
      fontWeight: "700",
      color: colors.foreground,
    },
    completeContainer: {
      alignItems: "center",
      marginBottom: 24,
    },
    successIcon: {
      marginBottom: 16,
    },
    completeTitle: {
      fontSize: isSmallScreen ? 20 : 24,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 8,
      textAlign: "center",
    },
    completeText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
      textAlign: "center",
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      height: isSmallScreen ? 48 : 52,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      color: colors.background,
      fontSize: isSmallScreen ? 15 : 16,
      fontWeight: "700",
    },
    backButton: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      height: isSmallScreen ? 48 : 52,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    backButtonText: {
      color: colors.foreground,
      fontSize: isSmallScreen ? 15 : 16,
      fontWeight: "700",
    },
    loginLink: {
      flexDirection: "row",
      justifyContent: "center",
      marginTop: 16,
    },
    loginLinkText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
    },
    loginLinkButton: {
      marginLeft: 4,
      color: colors.primary,
      fontWeight: "600",
    },
  });

  const getStepTitle = () => {
    switch (step) {
      case "email":
        return "Create Account";
      case "password":
        return "Set Password";
      case "profile":
        return "Profile Details";
      case "verification":
        return "Verify Email";
      case "complete":
        return "Welcome!";
      default:
        return "";
    }
  };

  const getStepSubtitle = () => {
    switch (step) {
      case "email":
        return "Enter your email address";
      case "password":
        return "Create a secure password";
      case "profile":
        return "Tell us about yourself";
      case "verification":
        return "We've sent a code to your email";
      case "complete":
        return "Your account is ready";
      default:
        return "";
    }
  };

  const getStepNumber = () => {
    switch (step) {
      case "email":
        return 1;
      case "password":
        return 2;
      case "profile":
        return 3;
      case "verification":
        return 4;
      case "complete":
        return 5;
      default:
        return 0;
    }
  };

  return (
    <ScreenContainer containerClassName="bg-background">
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Step Indicator */}
          <View style={styles.stepIndicator}>
            {[1, 2, 3, 4, 5].map((num) => (
              <View
                key={num}
                style={[
                  styles.stepDot,
                  (num <= getStepNumber() || step === "complete") && styles.stepDotActive,
                ]}
              />
            ))}
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{getStepTitle()}</Text>
            <Text style={styles.subtitle}>{getStepSubtitle()}</Text>
          </View>

          {/* Email Step */}
          {step === "email" && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                  <MaterialIcons name="email" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="your@email.com"
                    placeholderTextColor={colors.muted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
                {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
              </View>
            </View>
          )}

          {/* Password Step */}
          {step === "password" && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                  <MaterialIcons name="lock" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="At least 6 characters"
                    placeholderTextColor={colors.muted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                    <MaterialIcons name={showPassword ? "visibility" : "visibility-off"} size={20} color={colors.muted} />
                  </Pressable>
                </View>
                {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputWrapperError]}>
                  <MaterialIcons name="lock" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm your password"
                    placeholderTextColor={colors.muted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                    <MaterialIcons name={showConfirmPassword ? "visibility" : "visibility-off"} size={20} color={colors.muted} />
                  </Pressable>
                </View>
                {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
              </View>
            </View>
          )}

          {/* Profile Step */}
          {step === "profile" && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <View style={[styles.inputWrapper, errors.fullName && styles.inputWrapperError]}>
                  <MaterialIcons name="person" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Your full name"
                    placeholderTextColor={colors.muted}
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>
                {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                  <MaterialIcons name="phone" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="+977-98xxxxxxxx"
                    placeholderTextColor={colors.muted}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                </View>
                {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Fare Type</Text>
                <View style={styles.fareTypeContainer}>
                  {(["Student", "Regular", "Senior"] as const).map((type) => (
                    <Pressable
                      key={type}
                      style={[
                        styles.fareTypeButton,
                        fareType === type && styles.fareTypeButtonActive,
                      ]}
                      onPress={() => setFareType(type)}
                    >
                      <Text
                        style={[
                          styles.fareTypeText,
                          fareType === type && styles.fareTypeTextActive,
                        ]}
                      >
                        {type}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* Verification Step */}
          {step === "verification" && (
            <View style={styles.verificationContainer}>
              <Text style={styles.verificationText}>
                We've sent a 4-digit verification code to {email}
              </Text>
              <View style={styles.codeInputContainer}>
                {[0, 1, 2, 3].map((idx) => (
                  <TextInput
                    key={idx}
                    style={styles.codeInput}
                    placeholder="0"
                    placeholderTextColor={colors.muted}
                    maxLength={1}
                    keyboardType="number-pad"
                    value={verificationCode[idx] || ""}
                    onChangeText={(text) => {
                      const newCode = verificationCode.split("");
                      newCode[idx] = text;
                      setVerificationCode(newCode.join(""));
                    }}
                  />
                ))}
              </View>
              {errors.verification && <Text style={styles.errorText}>{errors.verification}</Text>}
            </View>
          )}

          {/* Complete Step */}
          {step === "complete" && (
            <View style={styles.completeContainer}>
              <View style={styles.successIcon}>
                <MaterialIcons name="check-circle" size={64} color={colors.success} />
              </View>
              <Text style={styles.completeTitle}>Account Created!</Text>
              <Text style={styles.completeText}>
                Welcome {fullName.split(" ")[0]}! Your account is ready to use.
              </Text>
            </View>
          )}

          {/* Action Buttons */}
          <View>
            {step !== "complete" && (
              <Pressable
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={() => {
                  if (step === "email") handleEmailNext();
                  else if (step === "password") handlePasswordNext();
                  else if (step === "profile") handleProfileNext();
                  else if (step === "verification") handleVerification();
                }}
                disabled={loading}
              >
                <Text style={styles.buttonText}>
                  {loading ? "Please wait..." : "Next"}
                </Text>
              </Pressable>
            )}

            {step === "complete" && (
              <Pressable
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleCompleteSignUp}
                disabled={loading}
              >
                <Text style={styles.buttonText}>
                  {loading ? "Setting up..." : "Get Started"}
                </Text>
              </Pressable>
            )}

            {step !== "email" && step !== "complete" && (
              <Pressable
                style={styles.backButton}
                onPress={() => {
                  if (step === "password") setStep("email");
                  else if (step === "profile") setStep("password");
                  else if (step === "verification") setStep("profile");
                }}
              >
                <Text style={styles.backButtonText}>Back</Text>
              </Pressable>
            )}

            {step === "email" && (
              <View style={styles.loginLink}>
                <Text style={styles.loginLinkText}>Already have an account?</Text>
                <Pressable onPress={() => router.back()}>
                  <Text style={[styles.loginLinkText, styles.loginLinkButton]}>Login</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
