import { create } from "zustand";
import * as authService from "@/lib/api/services/auth.service";
import * as storage from "@/lib/storage/secure-storage";
import { StorageKeys } from "@/lib/storage/secure-storage";
import type { LoginRequest, RegisterRequest, UserResponse } from "@/lib/api/types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  user: UserResponse | null;
  status: AuthStatus;
  /** Restore session from secure storage on app start. */
  restore: () => Promise<void>;
  login: (request: LoginRequest) => Promise<void>;
  register: (request: RegisterRequest) => Promise<UserResponse>;
  logout: () => Promise<void>;
  /** Called by the API client on 401. */
  sessionExpired: () => void;
  setUser: (user: UserResponse) => void;
}

async function persistSession(accessToken: string, refreshToken: string, user: UserResponse) {
  await storage.setItem(StorageKeys.accessToken, accessToken);
  await storage.setItem(StorageKeys.refreshToken, refreshToken);
  await storage.setItem(StorageKeys.user, JSON.stringify(user));
}

async function clearSession() {
  await storage.removeItem(StorageKeys.accessToken);
  await storage.removeItem(StorageKeys.refreshToken);
  await storage.removeItem(StorageKeys.user);
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "loading",

  restore: async () => {
    const token = await storage.getItem(StorageKeys.accessToken);
    if (!token) {
      set({ user: null, status: "unauthenticated" });
      return;
    }

    // Show cached user immediately, then confirm with the backend.
    const cached = await storage.getItem(StorageKeys.user);
    if (cached) {
      try {
        set({ user: JSON.parse(cached), status: "authenticated" });
      } catch {
        // Corrupt cache — fall through to network fetch.
      }
    }

    try {
      const user = await authService.me();
      await storage.setItem(StorageKeys.user, JSON.stringify(user));
      set({ user, status: "authenticated" });
    } catch {
      // Network error with a cached user: stay authenticated (offline-friendly).
      // A 401 is handled globally by the client and calls sessionExpired().
      if (!cached) {
        await clearSession();
        set({ user: null, status: "unauthenticated" });
      }
    }
  },

  login: async (request) => {
    const response = await authService.login(request);
    await persistSession(response.accessToken, response.refreshToken, response.user);
    set({ user: response.user, status: "authenticated" });
  },

  register: async (request) => {
    const user = await authService.register(request);
    return user;
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch {
      // Logout must succeed locally even if the API call fails.
    }
    await clearSession();
    set({ user: null, status: "unauthenticated" });
  },

  sessionExpired: () => {
    void clearSession();
    set({ user: null, status: "unauthenticated" });
  },

  setUser: (user) => {
    void storage.setItem(StorageKeys.user, JSON.stringify(user));
    set({ user });
  },
}));
