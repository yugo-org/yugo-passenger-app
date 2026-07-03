/**
 * Centralized environment configuration.
 *
 * All runtime configuration comes from EXPO_PUBLIC_* env vars (inlined at
 * build time by Expo). Never hardcode URLs or secrets elsewhere in the app.
 */

const DEFAULT_API_BASE_URL = "https://api.yugoo.online";

export const env = {
  /** Base URL of the Yugo API gateway (no trailing slash). */
  apiBaseUrl: (process.env.EXPO_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, ""),

  /** When true, API services return local mock data instead of hitting the network. */
  useMocks: process.env.EXPO_PUBLIC_USE_MOCKS === "true",

  /** Request timeout in milliseconds. */
  apiTimeoutMs: Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS ?? 30_000),
} as const;
