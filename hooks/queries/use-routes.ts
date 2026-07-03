import { useQuery } from "@tanstack/react-query";
import * as routeService from "@/lib/api/services/route.service";
import { queryKeys } from "@/lib/query-client";

export function useRoutes() {
  return useQuery({
    queryKey: queryKeys.routes,
    queryFn: () => routeService.getRoutes(),
  });
}

export function useRouteDetail(routeId: string | null) {
  return useQuery({
    queryKey: routeId ? queryKeys.route(routeId) : ["routes", "none"],
    queryFn: () => routeService.getRoute(routeId!),
    enabled: Boolean(routeId),
  });
}

export function useRouteStops(routeId: string | null) {
  return useQuery({
    queryKey: routeId ? queryKeys.routeStops(routeId) : ["routes", "none", "stops"],
    queryFn: () => routeService.getRouteStops(routeId!),
    enabled: Boolean(routeId),
  });
}

export function useStops() {
  return useQuery({
    queryKey: queryKeys.stops,
    queryFn: () => routeService.getStops({ size: 200 }),
    staleTime: 5 * 60_000,
  });
}
