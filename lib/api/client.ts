import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { env } from "@/config/env";
import * as storage from "@/lib/storage/secure-storage";
import { StorageKeys } from "@/lib/storage/secure-storage";
import type { AuthResponse } from "@/lib/api/types";

/**
 * Shared HTTP client for the Yugo API gateway.
 *
 * - Attaches the JWT access token to every request.
 * - On 401, transparently refreshes the session once and retries; if refresh
 *   fails, clears the session and notifies listeners (auth store subscribes).
 * - Normalizes backend errors into ApiError.
 *
 * Note: the backend delivers the refresh token as an HttpOnly cookie for
 * browsers, but React Native does not persist it — so we store the token from
 * the login body and send it back explicitly as the "session-id" cookie.
 */

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

/** Subscribe to session expiry (unrecoverable 401). Returns unsubscribe. */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeoutMs,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await storage.getItem(StorageKeys.accessToken);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Let the platform set its own multipart boundary — the instance-level
  // "application/json" default otherwise wins and the upload gets sent with
  // the wrong Content-Type, silently dropping every form field server-side.
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

async function clearTokens(): Promise<void> {
  await storage.removeItem(StorageKeys.accessToken);
  await storage.removeItem(StorageKeys.refreshToken);
}

/** Single in-flight refresh shared by all 401-ed requests. */
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await storage.getItem(StorageKeys.refreshToken);
  if (!refreshToken) return null;

  try {
    // Plain axios (not apiClient) to avoid interceptor recursion.
    const { data } = await axios.post<AuthResponse>(
      `${env.apiBaseUrl}/api/v1/auth/refresh`,
      undefined,
      {
        timeout: env.apiTimeoutMs,
        headers: { Cookie: `session-id=${refreshToken}` },
      },
    );
    await storage.setItem(StorageKeys.accessToken, data.accessToken);
    if (data.refreshToken) {
      await storage.setItem(StorageKeys.refreshToken, data.refreshToken);
    }
    return data.accessToken;
  } catch {
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; error?: string; code?: string }>) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;
    const message =
      body?.message ?? body?.error ?? error.message ?? "Something went wrong. Please try again.";
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isAuthCall = config?.url?.includes("/api/v1/auth/") ?? false;

    if (status === 401 && config && !config._retried && !isAuthCall) {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;

      if (newToken) {
        config._retried = true;
        config.headers.Authorization = `Bearer ${newToken}`;
        return apiClient.request(config);
      }

      await clearTokens();
      unauthorizedListeners.forEach((listener) => listener());
    }

    throw new ApiError(message, status, body?.code);
  },
);
