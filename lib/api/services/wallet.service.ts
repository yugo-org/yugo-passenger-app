import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type {
  Page,
  PageParams,
  Transaction,
  TransactionSummary,
  WalletBalance,
} from "@/lib/api/types";

const BASE = "/api/v1/wallets";

export async function getBalance(): Promise<WalletBalance> {
  if (env.useMocks) {
    await mocks.mockDelay(300);
    return mocks.mockBalance;
  }
  const { data } = await apiClient.get<WalletBalance>(`${BASE}/balance`);
  return data;
}

export async function getTransactions(params?: PageParams): Promise<Page<TransactionSummary>> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockPage(mocks.mockTransactions);
  }
  const { data } = await apiClient.get<Page<TransactionSummary>>(`${BASE}/transactions/user`, {
    params: { sort: "createdAt,desc", ...params },
  });
  return data;
}

export async function getTransaction(transactionId: string): Promise<Transaction> {
  // Passenger-scoped endpoint; the bare /transactions/{id} is ADMIN-only (gateway 403s a passenger).
  const { data } = await apiClient.get<Transaction>(`${BASE}/transactions/user/${transactionId}`);
  return data;
}

/**
 * Initiate a Khalti top-up. Returns a transaction whose paymentUrl must be
 * opened in the browser to complete payment. Requires an idempotency key so
 * retries never double-charge.
 */
export async function topUp(
  amount: number,
  idempotencyKey: string,
  returnUrl?: string,
): Promise<Transaction> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockTopUpTransaction(amount);
  }
  const { data } = await apiClient.post<Transaction>(
    `${BASE}/topup`,
    { amount, returnUrl },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
  return data;
}
