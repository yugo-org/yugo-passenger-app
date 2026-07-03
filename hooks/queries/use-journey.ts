import { useMutation } from "@tanstack/react-query";
import * as journeyService from "@/lib/api/services/journey.service";
import type { JourneyRequest } from "@/lib/api/types";

/** Journey planning is a mutation: user explicitly submits origin/destination. */
export function usePlanJourney() {
  return useMutation({
    mutationFn: (request: JourneyRequest) => journeyService.planJourney(request),
  });
}
