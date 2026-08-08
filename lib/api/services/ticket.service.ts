import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import * as storage from "@/lib/storage/secure-storage";

/**
 * Tickets — value locked out of the wallet up front so the passenger can ride with
 * no internet. Each fare is drawn from the ticket until it runs out; whatever is
 * left comes back to the wallet when the ticket expires or is cancelled.
 */

const BASE = "/api/v1/wallet/holds";
const CACHE_KEY = "yugo.ticket.active";

export interface Ticket {
  holdId: string;
  lockedAmount: number;
  remainingAmount: number;
  settledAmount: number;
  /** ACTIVE | SETTLED | EXPIRED | CANCELLED | OWED */
  status: string;
  /** What went back to the wallet when the ticket ended; only the unspent part. */
  releasedAmount?: number | null;
  expiresAt: string;
  createdAt: string;
  /** Signed QR payload — only returned when the ticket is created. */
  holdToken?: string | null;
}

/** The cached copy shown when the phone is offline. */
export interface CachedTicket extends Ticket {
  holdToken: string;
}

export async function createTicket(amount: number, validityHours: number): Promise<Ticket> {
  let data: Ticket;
  if (env.useMocks) {
    await mocks.mockDelay();
    data = mocks.mockTicket(amount, validityHours);
  } else {
    ({ data } = await apiClient.post<Ticket>(BASE, { amount, validityHours }));
  }
  if (data.holdToken) {
    await cacheTicket({ ...data, holdToken: data.holdToken });
  }
  return data;
}

export async function listTickets(): Promise<Ticket[]> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockTickets;
  }
  const { data } = await apiClient.get<Ticket[]>(BASE);
  return data ?? [];
}

export async function getTicket(holdId: string): Promise<Ticket> {
  if (env.useMocks) {
    await mocks.mockDelay(200);
    return mocks.mockTickets.find((t) => t.holdId === holdId) ?? mocks.mockTickets[0];
  }
  const { data } = await apiClient.get<Ticket>(`${BASE}/${holdId}`);
  return data;
}

/** Rides this ticket paid for — where the locked value went. */
export async function getTicketUsage(holdId: string) {
  if (env.useMocks) {
    await mocks.mockDelay(200);
    return [] as { tripId: string; discountedFare: number; startedAt: string; completedAt: string | null }[];
  }
  const { data } = await apiClient.get<{
    content: { tripId: string; discountedFare: number; startedAt: string; completedAt: string | null }[];
  }>(`/api/v1/trips/by-ticket/${holdId}`, { params: { page: 0, size: 50 } });
  return data?.content ?? [];
}

export async function cancelTicket(holdId: string): Promise<Ticket> {
  if (env.useMocks) {
    await mocks.mockDelay();
    await clearCachedTicket();
    return { ...mocks.mockTickets[0], holdId, status: "CANCELLED", remainingAmount: 0 };
  }
  const { data } = await apiClient.post<Ticket>(`${BASE}/${holdId}/cancel`, {});
  const cached = await readCachedTicket();
  if (cached?.holdId === holdId) await clearCachedTicket();
  return data;
}

/** The signed token never leaves the device once issued — it is the offline ticket. */
export async function cacheTicket(ticket: CachedTicket): Promise<void> {
  await storage.setItem(CACHE_KEY, JSON.stringify(ticket));
}

export async function readCachedTicket(): Promise<CachedTicket | null> {
  const raw = await storage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CachedTicket;
  } catch {
    return null;
  }
}

export async function clearCachedTicket(): Promise<void> {
  await storage.removeItem(CACHE_KEY);
}

/** Refresh the cached ticket's remaining value while online; drop it once it's done. */
export async function syncCachedTicket(): Promise<CachedTicket | null> {
  const cached = await readCachedTicket();
  if (!cached) return null;
  try {
    const fresh = await getTicket(cached.holdId);
    if (fresh.status !== "ACTIVE") {
      await clearCachedTicket();
      return null;
    }
    const updated = { ...cached, ...fresh, holdToken: cached.holdToken };
    await cacheTicket(updated);
    return updated;
  } catch {
    // Offline or unreachable — keep showing what we have.
    return cached;
  }
}
