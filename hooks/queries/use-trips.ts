import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as tripService from "@/lib/api/services/trip.service";
import { queryKeys } from "@/lib/query-client";
import type { EndTripRequest, PageParams, TripStatus } from "@/lib/api/types";

export function useTrips(params?: PageParams & { status?: TripStatus }) {
  return useQuery({
    queryKey: params ? [...queryKeys.trips, params] : queryKeys.trips,
    queryFn: () => tripService.getTrips(params),
  });
}

export function useTripDetail(tripId: string | null) {
  return useQuery({
    queryKey: tripId ? [...queryKeys.trips, tripId] : ["trips", "none"],
    queryFn: () => tripService.getTrip(tripId!),
    enabled: Boolean(tripId),
  });
}

/**
 * The passenger's in-progress trip, if any. Trips are started by the
 * conductor device scanning the passenger's QR, so the app discovers an
 * active trip by polling its own STARTED trips.
 */
export function useActiveTrip(options?: { poll?: boolean; intervalMs?: number }) {
  const query = useQuery({
    queryKey: queryKeys.activeTrip,
    queryFn: () => tripService.getTrips({ status: "STARTED", size: 1 }),
    // The tap screen passes a shorter interval: this poll is how the phone learns its code
    // was just scanned, and every second of delay is a second the passenger could show a
    // code the server has already spent.
    refetchInterval: options?.poll ? (options.intervalMs ?? 10_000) : false,
  });
  return { ...query, activeTrip: query.data?.content[0] ?? null };
}

/** Tap-out: ends the trip, refreshes trip history + wallet. */
export function useEndTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tripId, request }: { tripId: string; request: EndTripRequest }) =>
      tripService.endTrip(tripId, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.activeTrip });
      void queryClient.invalidateQueries({ queryKey: queryKeys.trips });
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
    },
  });
}
