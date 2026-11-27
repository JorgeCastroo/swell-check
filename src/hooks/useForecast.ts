"use client";

import { useQuery } from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import { buildMock } from "@/lib/mock";
import { fetchForecast } from "@/lib/openmeteo";
import { getSpot } from "@/lib/spots";

export const FORECAST_STALE_MS = 30 * 60 * 1000;

/** Previsão da praia. Com `mock`, usa dados de teste (?mock=1). */
export function useForecast(spotId: string, mock: boolean) {
  return useQuery({
    queryKey: ["forecast", spotId, mock ? "mock" : "live"],
    queryFn: ({ signal }) => {
      const spot = getSpot(spotId);
      if (mock) return buildMock(spot, formatInTimeZone(Date.now(), spot.tz, "yyyy-MM-dd"));
      return fetchForecast(spot, signal);
    },
    staleTime: FORECAST_STALE_MS,
  });
}
