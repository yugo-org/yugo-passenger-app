import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as walletService from "@/lib/api/services/wallet.service";
import { queryKeys } from "@/lib/query-client";

export function useWalletBalance() {
  return useQuery({
    queryKey: queryKeys.wallet,
    queryFn: walletService.getBalance,
  });
}

export function useTransactions() {
  return useQuery({
    queryKey: queryKeys.transactions,
    queryFn: () => walletService.getTransactions(),
  });
}

export function useTopUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ amount, idempotencyKey }: { amount: number; idempotencyKey: string }) =>
      walletService.topUp(amount, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
    },
  });
}
