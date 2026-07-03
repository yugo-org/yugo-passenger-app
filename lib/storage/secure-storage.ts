import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

/**
 * Platform-aware key-value storage.
 *
 * - Native: expo-secure-store (Keychain / Keystore)
 * - Web: localStorage via AsyncStorage (SecureStore is unavailable on web)
 */
const isWeb = Platform.OS === "web";

export async function getItem(key: string): Promise<string | null> {
  try {
    return isWeb ? await AsyncStorage.getItem(key) : await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    await AsyncStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    if (isWeb) {
      await AsyncStorage.removeItem(key);
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  } catch {
    // Removal failures are non-fatal (item may not exist).
  }
}

export const StorageKeys = {
  accessToken: "yugo.access_token",
  refreshToken: "yugo.refresh_token",
  user: "yugo.user",
} as const;
