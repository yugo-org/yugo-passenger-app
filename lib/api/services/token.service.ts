import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type { QrTokenResponse } from "@/lib/api/types";

const BASE = "/api/token";

/**
 * Generate a short-lived QR token the conductor device scans to start a trip.
 * (NFC token generation requires a device private key and belongs to the
 * conductor device, not the passenger app.)
 */
export async function generateQrToken(userId: string): Promise<QrTokenResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return { token: `MOCK-QR-${userId.slice(0, 8)}` };
  }
  const { data } = await apiClient.post<QrTokenResponse>(`${BASE}/qr/generate`, undefined, {
    params: { userId },
  });
  return data;
}
