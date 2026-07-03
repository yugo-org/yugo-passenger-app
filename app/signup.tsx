import { ScrollView, Text, View, StyleSheet, Pressable, useWindowDimensions, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { BrandLogo } from "@/components/brand-logo";
import { useColors } from "@/hooks/use-colors";
import { useAuthStore } from "@/lib/stores/auth-store";
import { sendOtp, verifyOtp } from "@/lib/api/services/auth.service";
import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";

type SignUpStep = "email" | "password" | "profile" | "verify";

const FARE_TYPE_TO_USER_TYPE = {
  Student: "STUDENT",
  Regular: "REGULAR",
  Senior: "SENIOR",
} as const;

export default function SignUpScreen() {
  const colors = useColors();
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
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
  const [otpCode, setOtpCode] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const confirmPasswordRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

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

  const handleProfileNext = async () => {
    const newErrors: Record<string, string> = {};
    if (!fullName.trim()) newErrors.fullName = "Full name is required";
    if (!phone.trim()) newErrors.phone = "Phone number is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});

    setLoading(true);
    try {
      await sendOtp({ recipient: phone.trim(), type: "PHONE" });
      setResendCountdown(30);
      setStep("verify");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to send verification code. Please try again.";
      Alert.alert("Verification Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCountdown > 0) return;
    try {
      await sendOtp({ recipient: phone.trim(), type: "PHONE" });
      setResendCountdown(30);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to resend code. Please try again.";
      Alert.alert("Resend Failed", message);
    }
  };

  const handleVerifyAndCreate = async () => {
    const code = otpCode.trim();
    if (code.length !== 6) {
      setErrors({ otpCode: "Enter the 6-digit code" });
      return;
    }
    setErrors({});

    setLoading(true);
    try {
      const result = await verifyOtp({ recipient: phone.trim(), code, type: "PHONE" });
      if (!result.verified) {
        Alert.alert("Verification Failed", result.message);
        return;
      }
      await register({
        fullName: fullName.trim(),
        phone: phone.trim(),
        password,
        email: email.trim() || undefined,
        userType: FARE_TYPE_TO_USER_TYPE[fareType],
        otpType: "PHONE",
        otpCode: code,
      });
      Alert.alert("Account Created", "Your account is ready. Please log in to continue.");
      router.replace("/login");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed. Please try again.";
      Alert.alert("Registration Failed", message);
    } finally {
      setLoading(false);
    }
  };

  const handlePrimaryAction = () => {
    if (step === "email") handleEmailNext();
    else if (step === "password") handlePasswordNext();
    else if (step === "profile") handleProfileNext();
    else if (step === "verify") handleVerifyAndCreate();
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
    stepIndicator: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginBottom: 16,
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
      fontSize: isSmallScreen ? 24 : 28,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 8,
      textAlign: "center",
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
    fareTypeContainer: {
      flexDirection: "row",
      gap: 8,
    },
    fareTypeButton: {
      flex: 1,
      minHeight: 44,
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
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
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      minHeight: isSmallScreen ? 48 : 52,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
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
      minHeight: isSmallScreen ? 48 : 52,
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
      alignItems: "center",
      marginTop: 8,
    },
    loginLinkText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
    },
    loginLinkButton: {
      color: colors.primary,
      fontWeight: "600",
    },
    loginLinkPressable: {
      paddingVertical: 12,
      paddingHorizontal: 8,
      justifyContent: "center",
    },
    phoneDisplay: {
      fontSize: isSmallScreen ? 14 : 15,
      fontWeight: "600",
      color: colors.foreground,
      textAlign: "center",
      marginBottom: 16,
    },
    resendContainer: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
    },
    resendText: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.muted,
    },
    resendPressable: {
      paddingVertical: 12,
      paddingHorizontal: 8,
      justifyContent: "center",
    },
    resendLink: {
      fontSize: isSmallScreen ? 12 : 13,
      color: colors.primary,
      fontWeight: "600",
    },
    resendLinkDisabled: {
      color: colors.muted,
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
      case "verify":
        return "Verify Phone";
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
      case "verify":
        return "Enter the code sent to your phone";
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
      case "verify":
        return 4;
      default:
        return 0;
    }
  };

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
            <View style={styles.stepIndicator}>
              {[1, 2, 3, 4].map((num) => (
                <View
                  key={num}
                  style={[
                    styles.stepDot,
                    num <= getStepNumber() && styles.stepDotActive,
                  ]}
                />
              ))}
            </View>
            <Text style={styles.title}>{getStepTitle()}</Text>
            <Text style={styles.subtitle}>{getStepSubtitle()}</Text>
          </View>

          {/* Email Step */}
          {step === "email" && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <View style={[styles.inputWrapper, errors.email ? styles.inputWrapperError : null]}>
                  <MaterialIcons name="email" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="your@email.com"
                    placeholderTextColor={colors.muted}
                    value={email}
                    onChangeText={setEmail}
                    editable={!loading}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    onSubmitEditing={handleEmailNext}
                  />
                </View>
                {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
              </View>
            </View>
          )}

          {/* Password Step */}
          {step === "password" && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={[styles.inputWrapper, errors.password ? styles.inputWrapperError : null]}>
                  <MaterialIcons name="lock" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="At least 6 characters"
                    placeholderTextColor={colors.muted}
                    value={password}
                    onChangeText={setPassword}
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
                    <MaterialIcons name={showPassword ? "visibility" : "visibility-off"} size={20} color={colors.muted} />
                  </Pressable>
                </View>
                {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <View style={[styles.inputWrapper, errors.confirmPassword ? styles.inputWrapperError : null]}>
                  <MaterialIcons name="lock" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    ref={confirmPasswordRef}
                    style={styles.input}
                    placeholder="Confirm your password"
                    placeholderTextColor={colors.muted}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    editable={!loading}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                    returnKeyType="done"
                    onSubmitEditing={handlePasswordNext}
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeIcon}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    <MaterialIcons name={showConfirmPassword ? "visibility" : "visibility-off"} size={20} color={colors.muted} />
                  </Pressable>
                </View>
                {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
              </View>
            </View>
          )}

          {/* Profile Step */}
          {step === "profile" && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <View style={[styles.inputWrapper, errors.fullName ? styles.inputWrapperError : null]}>
                  <MaterialIcons name="person" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Your full name"
                    placeholderTextColor={colors.muted}
                    value={fullName}
                    onChangeText={setFullName}
                    editable={!loading}
                    autoCapitalize="words"
                    autoComplete="name"
                    textContentType="name"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => phoneRef.current?.focus()}
                  />
                </View>
                {errors.fullName ? <Text style={styles.errorText}>{errors.fullName}</Text> : null}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <View style={[styles.inputWrapper, errors.phone ? styles.inputWrapperError : null]}>
                  <MaterialIcons name="phone" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    ref={phoneRef}
                    style={styles.input}
                    placeholder="+977-98xxxxxxxx"
                    placeholderTextColor={colors.muted}
                    value={phone}
                    onChangeText={setPhone}
                    editable={!loading}
                    keyboardType="phone-pad"
                    autoCapitalize="none"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    returnKeyType="done"
                    onSubmitEditing={handleProfileNext}
                  />
                </View>
                {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}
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
                      disabled={loading}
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

          {/* Verify Phone Step */}
          {step === "verify" && (
            <View style={styles.formContainer}>
              <Text style={styles.phoneDisplay}>{phone.trim()}</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Verification Code</Text>
                <View style={[styles.inputWrapper, errors.otpCode ? styles.inputWrapperError : null]}>
                  <MaterialIcons name="sms" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="6-digit code"
                    placeholderTextColor={colors.muted}
                    value={otpCode}
                    onChangeText={setOtpCode}
                    editable={!loading}
                    keyboardType="number-pad"
                    maxLength={6}
                    autoCapitalize="none"
                    autoComplete="one-time-code"
                    textContentType="oneTimeCode"
                    returnKeyType="done"
                    onSubmitEditing={handleVerifyAndCreate}
                  />
                </View>
                {errors.otpCode ? <Text style={styles.errorText}>{errors.otpCode}</Text> : null}
              </View>

              <View style={styles.resendContainer}>
                <Text style={styles.resendText}>Didn&apos;t get a code?</Text>
                <Pressable
                  onPress={handleResendOtp}
                  disabled={resendCountdown > 0 || loading}
                  style={styles.resendPressable}
                  hitSlop={8}
                >
                  <Text style={[styles.resendLink, resendCountdown > 0 && styles.resendLinkDisabled]}>
                    {resendCountdown > 0 ? `Resend Code (${resendCountdown}s)` : "Resend Code"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View>
            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handlePrimaryAction}
              disabled={loading}
            >
              {loading ? (
                <>
                  <ActivityIndicator size="small" color={colors.background} />
                  <Text style={styles.buttonText}>Please wait...</Text>
                </>
              ) : (
                <Text style={styles.buttonText}>
                  {step === "verify"
                    ? "Verify & Create Account"
                    : step === "profile"
                      ? "Create Account"
                      : "Next"}
                </Text>
              )}
            </Pressable>

            {step !== "email" && (
              <Pressable
                style={styles.backButton}
                disabled={loading}
                onPress={() => {
                  if (step === "password") setStep("email");
                  else if (step === "profile") setStep("password");
                  else if (step === "verify") setStep("profile");
                }}
              >
                <Text style={styles.backButtonText}>Back</Text>
              </Pressable>
            )}

            {step === "email" && (
              <View style={styles.loginLink}>
                <Text style={styles.loginLinkText}>Already have an account?</Text>
                <Pressable
                  onPress={() => router.back()}
                  style={styles.loginLinkPressable}
                  hitSlop={8}
                >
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
