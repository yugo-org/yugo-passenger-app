import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState, useEffect } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { useColors } from "@/hooks/use-colors";
import { useAppStore } from "@/lib/store";
import { MaterialIcons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";

export default function TapScreen() {
  const colors = useColors();
  const { user, currentTrip, startTrip, endTrip } = useAppStore();
  const [elapsedTime, setElapsedTime] = useState(0);

  const ripple1Scale = useSharedValue(1);
  const ripple1Opacity = useSharedValue(1);
  const ripple2Scale = useSharedValue(1);
  const ripple2Opacity = useSharedValue(1);
  const ripple3Scale = useSharedValue(1);
  const ripple3Opacity = useSharedValue(1);

  useEffect(() => {
    ripple1Scale.value = withRepeat(
      withTiming(1.5, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    ripple1Opacity.value = withRepeat(
      withTiming(0, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );

    ripple2Scale.value = withRepeat(
      withTiming(1.5, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    ripple2Opacity.value = withRepeat(
      withTiming(0, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );

    ripple3Scale.value = withRepeat(
      withTiming(1.5, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    ripple3Opacity.value = withRepeat(
      withTiming(0, { duration: 1200, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
  }, []);

  useEffect(() => {
    if (!currentTrip.isActive) return;
    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [currentTrip.isActive]);

  const ripple1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ripple1Scale.value }],
    opacity: ripple1Opacity.value,
  }));

  const ripple2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ripple2Scale.value }],
    opacity: ripple2Opacity.value,
  }));

  const ripple3Style = useAnimatedStyle(() => ({
    transform: [{ scale: ripple3Scale.value }],
    opacity: ripple3Opacity.value,
  }));

  const handleTap = () => {
    if (currentTrip.isActive) {
      endTrip();
      setElapsedTime(0);
    } else {
      startTrip("23");
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 24,
    },
    centerContent: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    ripplesContainer: {
      width: 280,
      height: 280,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 40,
    },
    ripple: {
      position: "absolute",
      width: 280,
      height: 280,
      borderRadius: 140,
      borderWidth: 2,
      borderColor: colors.primary,
    },
    tapButton: {
      width: 280,
      height: 280,
      borderRadius: 140,
      backgroundColor: currentTrip.isActive ? colors.success : colors.primary,
      justifyContent: "center",
      alignItems: "center",
      zIndex: 10,
    },
    tapLabel: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.background,
      marginTop: 16,
      textAlign: "center",
    },
    walletBalance: {
      fontSize: 12,
      marginTop: 8,
    },
    fareTypePill: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      marginTop: 12,
    },
    fareTypeText: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.background,
    },
    tappedInContent: {
      alignItems: "center",
      gap: 12,
    },
    checkmark: {
      marginBottom: 16,
    },
    tappedInTitle: {
      fontSize: 20,
      fontWeight: "700",
      color: colors.foreground,
    },
    tokenText: {
      fontSize: 12,
      color: colors.muted,
      fontFamily: "monospace",
    },
    instructionText: {
      fontSize: 14,
      color: colors.muted,
      marginTop: 8,
    },
    timerText: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.success,
      marginTop: 16,
    },
    offlineBanner: {
      backgroundColor: colors.warning,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      marginBottom: 24,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    offlineBannerText: {
      color: colors.background,
      fontSize: 12,
      fontWeight: "600",
      flex: 1,
    },
    bottomButtons: {
      gap: 12,
    },
  });

  if (!user) {
    return (
      <ScreenContainer>
        <Text style={{ color: colors.foreground }}>Loading...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer containerClassName="bg-background">
      <View style={styles.container}>
        <View style={styles.offlineBanner}>
          <MaterialIcons name="wifi-off" size={16} color={colors.background} />
          <Text style={styles.offlineBannerText}>Offline Mode · Token signed locally</Text>
        </View>

        <View style={styles.centerContent}>
          {!currentTrip.isActive ? (
            <>
              <View style={styles.ripplesContainer}>
                <Animated.View style={[styles.ripple, ripple1Style]} />
                <Animated.View style={[styles.ripple, ripple2Style]} />
                <Animated.View style={[styles.ripple, ripple3Style]} />

                <Pressable
                  style={[styles.tapButton]}
                  onPress={handleTap}
                  android_ripple={{ color: "rgba(255,255,255,0.2)" }}
                >
                  <MaterialIcons name="cell-tower" size={80} color={colors.background} />
                </Pressable>
              </View>

              <Text style={styles.tapLabel}>Hold phone to conductor device</Text>
              <Text style={[styles.walletBalance, { color: colors.muted }]}>Balance: NPR {user.balance.toFixed(2)}</Text>
              <View style={[styles.fareTypePill, { backgroundColor: colors.warning }]}>
                <Text style={styles.fareTypeText}>{user.fareType} Fare</Text>
              </View>
            </>
          ) : (
            <View style={styles.tappedInContent}>
              <MaterialIcons
                name="check-circle"
                size={80}
                color={colors.success}
                style={styles.checkmark}
              />
              <Text style={styles.tappedInTitle}>Tapped In!</Text>
              <Text style={styles.tokenText}>Token: {currentTrip.token}</Text>
              <Text style={styles.instructionText}>Tap out when you arrive</Text>
              <Text style={styles.timerText}>{formatTime(elapsedTime)} · riding</Text>
            </View>
          )}
        </View>

        <View style={styles.bottomButtons}>
          {currentTrip.isActive && (
            <Button onPress={handleTap} variant="success" fullWidth>
              Tap Out
            </Button>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
