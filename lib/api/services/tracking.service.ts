import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type { BusPosition, FleetPosition } from "@/lib/api/types";

/** Positions of buses seen on a route in the last 10 minutes. */
export async function getRouteBusPositions(routeId: string): Promise<BusPosition[]> {
  if (env.useMocks) {
    await mocks.mockDelay(300);
    return mocks.mockBusPositions;
  }
  const { data } = await apiClient.get<BusPosition[]>(
    `/api/v1/tracking/buses/${routeId}/positions`,
  );
  return data;
}

/** Every active bus fleet-wide (any route) with last known position + online status. */
export async function getAllBusPositions(): Promise<FleetPosition[]> {
  if (env.useMocks) {
    await mocks.mockDelay(300);
    return mocks.mockFleetPositions;
  }
  const { data } = await apiClient.get<FleetPosition[]>(`/api/v1/tracking/positions`);
  return data;
}

/** Latest position of a single bus; null when not seen recently (204). */
export async function getBusPosition(busId: string): Promise<BusPosition | null> {
  if (env.useMocks) {
    await mocks.mockDelay(300);
    return mocks.mockBusPositions.find((bus) => bus.busId === busId) ?? mocks.mockBusPositions[0];
  }
  const response = await apiClient.get<BusPosition>(`/api/v1/tracking/buses/${busId}/position`);
  return response.status === 204 ? null : response.data;
}
