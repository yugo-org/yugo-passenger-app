import { env } from "@/config/env";
import { apiClient } from "@/lib/api/client";
import * as mocks from "@/lib/api/mocks";
import type { JourneyRequest, JourneyResponse } from "@/lib/api/types";

/** Plan a journey between two stops (A* planner in yugo-routing). */
export async function planJourney(request: JourneyRequest): Promise<JourneyResponse> {
  if (env.useMocks) {
    await mocks.mockDelay(900);
    return { journeys: mocks.mockJourneys, appliedPreference: request.preference ?? "FASTEST" };
  }
  const { data } = await apiClient.post<JourneyResponse>("/api/v1/routing/journeys", request);
  return data;
}
