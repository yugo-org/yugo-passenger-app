import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type {
  AuthResponse,
  LoginRequest,
  OtpRequest,
  OtpResponse,
  OtpVerifyRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserResponse,
} from "@/lib/api/types";

const BASE = "/api/v1/auth";

export async function login(request: LoginRequest): Promise<AuthResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockAuthResponse;
  }
  const { data } = await apiClient.post<AuthResponse>(`${BASE}/login`, request);
  return data;
}

export async function register(request: RegisterRequest): Promise<UserResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return { ...mocks.mockUser, fullName: request.fullName, phone: request.phone };
  }
  const { data } = await apiClient.post<UserResponse>(`${BASE}/register`, request);
  return data;
}

/**
 * Refresh the session. The backend reads the refresh token from the
 * "session-id" cookie; React Native doesn't persist HttpOnly cookies, so we
 * send the stored token explicitly. Normally handled automatically by the
 * API client's 401 interceptor — call directly only for proactive refresh.
 */
export async function refresh(refreshToken: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>(`${BASE}/refresh`, undefined, {
    headers: { Cookie: `session-id=${refreshToken}` },
  });
  return data;
}

export async function me(): Promise<UserResponse> {
  if (env.useMocks) {
    await mocks.mockDelay(200);
    return mocks.mockUser;
  }
  const { data } = await apiClient.get<UserResponse>(`${BASE}/me`);
  return data;
}

export async function logout(): Promise<void> {
  if (env.useMocks) return;
  await apiClient.post(`${BASE}/logout`);
}

export async function sendOtp(request: OtpRequest): Promise<OtpResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return { verified: false, message: "OTP sent (mock)" };
  }
  const { data } = await apiClient.post<OtpResponse>(`${BASE}/otp/send`, request);
  return data;
}

export async function verifyOtp(request: OtpVerifyRequest): Promise<OtpResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return { verified: true, message: "Verified (mock)" };
  }
  const { data } = await apiClient.post<OtpResponse>(`${BASE}/otp/verify`, request);
  return data;
}

export async function requestPasswordReset(phone: string): Promise<void> {
  if (env.useMocks) return mocks.mockDelay();
  await apiClient.post(`${BASE}/password/reset-request`, undefined, { params: { phone } });
}

export async function resetPassword(phone: string, otp: string, newPassword: string): Promise<void> {
  if (env.useMocks) return mocks.mockDelay();
  await apiClient.post(`${BASE}/password/reset`, undefined, {
    params: { phone, otp, newPassword },
  });
}

export async function updateProfile(
  userId: string,
  request: UpdateProfileRequest,
): Promise<UserResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return { ...mocks.mockUser, ...request };
  }
  const { data } = await apiClient.patch<UserResponse>(`/api/v1/users/${userId}`, request);
  return data;
}
