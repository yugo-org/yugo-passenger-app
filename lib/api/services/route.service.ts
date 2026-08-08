import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type {
  FareCalculation,
  Page,
  PageParams,
  RouteDetail,
  RouteStop,
  RouteSummary,
  Stop,
  UserType,
} from "@/lib/api/types";

export async function getRoutes(params?: PageParams): Promise<Page<RouteSummary>> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockPage(mocks.mockRoutes);
  }
  const { data } = await apiClient.get<Page<RouteSummary>>("/api/v1/routes", { params });
  return data;
}

export async function getRoute(routeId: string): Promise<RouteDetail> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockRouteDetail(routeId);
  }
  const { data } = await apiClient.get<RouteDetail>(`/api/v1/routes/${routeId}`);
  return data;
}

export async function getRouteStops(routeId: string): Promise<RouteStop[]> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockRouteStops;
  }
  const { data } = await apiClient.get<RouteStop[]>(`/api/v1/routes/${routeId}/stops`);
  return data;
}

export async function getStops(params?: PageParams): Promise<Page<Stop>> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockPage(mocks.mockStops);
  }
  const { data } = await apiClient.get<Page<Stop>>("/api/v1/stops", { params });
  return data;
}

export interface NearbyRoute {
  routeId: string;
  code: string;
  name: string;
  distanceMeters: number;
}

/** Active routes whose path passes closest to a coordinate, nearest first. */
export async function getNearbyRoutes(lat: number, lon: number, limit = 5): Promise<NearbyRoute[]> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockNearbyRoutes.slice(0, limit);
  }
  const { data } = await apiClient.get<NearbyRoute[]>("/api/v1/routes/nearby", {
    params: { lat, lon, limit },
  });
  return data;
}

export async function getNearestStop(
  lat: number,
  lon: number,
  routeId?: string,
): Promise<Stop> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockStops[0];
  }
  const { data } = await apiClient.get<Stop>("/api/v1/stops/nearest", {
    params: { lat, lon, routeId },
  });
  return data;
}

export async function calculateFare(
  routeId: string,
  fromStopId: string,
  toStopId: string,
  userType: UserType,
): Promise<FareCalculation> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockFareCalculation;
  }
  const { data } = await apiClient.get<FareCalculation>("/api/v1/fares/calculate", {
    params: { routeId, fromStopId, toStopId, userType },
  });
  return data;
}
