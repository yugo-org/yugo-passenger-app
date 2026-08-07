import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";

/**
 * App-wide React Query client.
 *
 * Retries transient failures only — client errors (4xx) never retry.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        staleTime: 5 * 60_000,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
            return false;
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

/** Centralized query keys — always reference these, never inline string arrays. */
export const queryKeys = {
  me: ["auth", "me"] as const,
  wallet: ["wallet"] as const,
  transactions: ["wallet", "transactions"] as const,
  trips: ["trips"] as const,
  activeTrip: ["trips", "active"] as const,
  routes: ["routes"] as const,
  route: (id: string) => ["routes", id] as const,
  routeStops: (id: string) => ["routes", id, "stops"] as const,
  stops: ["stops"] as const,
  journey: (originStopId: string, destinationStopId: string) =>
    ["journey", originStopId, destinationStopId] as const,
  busPositions: (routeId: string) => ["tracking", "route", routeId] as const,
  passengerToken: ["token"] as const,
} as const;
