import { useQuery } from "@tanstack/react-query";
import * as trackingService from "@/lib/api/services/tracking.service";
import { queryKeys } from "@/lib/query-client";

/** Live bus positions on a route, polled every 15s while the screen is open. */
export function useRouteBusPositions(routeId: string | null) {
  return useQuery({
    queryKey: routeId ? queryKeys.busPositions(routeId) : ["tracking", "none"],
    queryFn: () => trackingService.getRouteBusPositions(routeId!),
    enabled: Boolean(routeId),
    refetchInterval: 15_000,
  });
}

/** All live buses fleet-wide, polled every 12s. Enable only when the "All" view is active. */
export function useAllBusPositions(enabled: boolean) {
  return useQuery({
    queryKey: ["tracking", "fleet"],
    queryFn: () => trackingService.getAllBusPositions(),
    enabled,
    refetchInterval: 12_000,
  });
}
