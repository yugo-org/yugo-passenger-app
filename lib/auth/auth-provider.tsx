import { useRouter, useSegments } from "expo-router";
import { PropsWithChildren, useEffect } from "react";
import { onUnauthorized } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";

/**
 * Restores the session on app start, reacts to global 401s, and guards
 * routes: unauthenticated users are sent to /login, authenticated users
 * away from the auth screens.
 */
export function AuthProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const segments = useSegments();
  const status = useAuthStore((state) => state.status);
  const restore = useAuthStore((state) => state.restore);
  const sessionExpired = useAuthStore((state) => state.sessionExpired);

  useEffect(() => {
    void restore();
    return onUnauthorized(sessionExpired);
  }, [restore, sessionExpired]);

  useEffect(() => {
    if (status === "loading") return;
    const inAuthScreen =
      segments[0] === "login" || segments[0] === "signup" || segments[0] === "forgot-password";

    if (status === "unauthenticated" && !inAuthScreen) {
      router.replace("/login");
    } else if (status === "authenticated" && inAuthScreen) {
      router.replace("/(tabs)");
    }
  }, [status, segments, router]);

  return children;
}
