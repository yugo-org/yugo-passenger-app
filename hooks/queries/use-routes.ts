import { useQuery } from "@tanstack/react-query";
import * as routeService from "@/lib/api/services/route.service";
import { queryKeys } from "@/lib/query-client";
import type { PageParams } from "@/lib/api/types";

export function useRoutes(params?: PageParams) {
  return useQuery({
    queryKey: params ? [...queryKeys.routes, params] : queryKeys.routes,
    queryFn: () => routeService.getRoutes(params),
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
