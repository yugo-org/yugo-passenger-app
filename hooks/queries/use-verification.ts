import { useQuery } from "@tanstack/react-query";
import * as verification from "@/lib/api/services/verification.service";
import type { VerificationRequestDto } from "@/lib/api/types";

export function useVerificationRequests(userId: string | undefined) {
  return useQuery({
    queryKey: ["verification", userId],
    queryFn: () => verification.getVerificationRequests(userId!),
    enabled: !!userId,
  });
}

function requestTime(r: VerificationRequestDto): number {
  return r.createdAt ? new Date(r.createdAt).getTime() : 0;
}

/** Most recently submitted verification request, if any. */
export function latestRequest(requests: VerificationRequestDto[] | undefined): VerificationRequestDto | null {
  if (!requests || requests.length === 0) return null;
  return [...requests].sort((a, b) => requestTime(b) - requestTime(a))[0];
}
