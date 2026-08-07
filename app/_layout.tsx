import "@/global.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import * as Location from "expo-location";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import "@/lib/_core/nativewind-pressable";
import { ThemeProvider } from "@/lib/theme-provider";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";

import { createQueryClient } from "@/lib/query-client";
import { AuthProvider } from "@/lib/auth/auth-provider";
import { AlertHost } from "@/lib/alert";

export const unstable_settings = {
  anchor: "(tabs)",
  initialRouteName: "login",
};

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);

  // Ask for location once on startup so nearest-route / live buses / tap-in work.
  useEffect(() => {
    Location.requestForegroundPermissionsAsync().catch(() => {});
  }, []);

  return (
    <ThemeProvider>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="login" options={{ presentation: "fullScreenModal" }} />
                <Stack.Screen name="signup" options={{ presentation: "fullScreenModal" }} />
                <Stack.Screen name="forgot-password" options={{ presentation: "fullScreenModal" }} />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="trip/[tripId]" />
                <Stack.Screen name="transaction/[transactionId]" />
                <Stack.Screen name="kyc" />
                <Stack.Screen name="live-buses" />
              </Stack>
              <StatusBar style="auto" />
              <AlertHost />
            </AuthProvider>
          </QueryClientProvider>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
