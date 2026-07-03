import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type {
  EndTripRequest,
  Page,
  PageParams,
  StartTripRequest,
  TripDetailResponse,
  TripResponse,
  TripStatus,
} from "@/lib/api/types";

const BASE = "/api/v1/trips";

export async function startTrip(request: StartTripRequest): Promise<TripResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockActiveTrip;
  }
  const { data } = await apiClient.post<TripResponse>(`${BASE}/start`, request);
  return data;
}

export async function endTrip(tripId: string, request: EndTripRequest): Promise<TripResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    return mocks.mockCompletedTrip(tripId);
  }
  const { data } = await apiClient.post<TripResponse>(`${BASE}/${tripId}/end`, request);
  return data;
}

export async function getTrips(
  params?: PageParams & { status?: TripStatus },
): Promise<Page<TripResponse>> {
  if (env.useMocks) {
    await mocks.mockDelay();
    const trips = mocks.mockTripHistory
      .filter((trip) => !params?.status || trip.status === params.status)
      .map((trip) => ({
        tripId: trip.tripId,
        deviceId: null,
        status: trip.status,
        baseFare: trip.baseFare,
        discountedFare: trip.discountedFare,
        startedAt: trip.startedAt,
        completedAt: trip.completedAt,
      }));
    return mocks.mockPage(trips);
  }
  const { data } = await apiClient.get<Page<TripResponse>>(BASE, {
    params: { sort: "startedAt,desc", ...params },
  });
  return data;
}

export async function getTrip(tripId: string): Promise<TripDetailResponse> {
  if (env.useMocks) {
    await mocks.mockDelay();
    const trip = mocks.mockTripHistory.find((t) => t.tripId === tripId);
    if (!trip) throw new Error("Trip not found");
    return trip;
  }
  const { data } = await apiClient.get<TripDetailResponse>(`${BASE}/${tripId}`);
  return data;
}
