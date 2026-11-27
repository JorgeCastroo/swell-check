"use client";

import { queryOptions, useQueries, useQuery } from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import { buildMock } from "@/lib/mock";
import { fetchForecast } from "@/lib/openmeteo";
import { getSpot } from "@/lib/spots";
import type { Spot } from "@/lib/types";

export const FORECAST_STALE_MS = 30 * 60 * 1000;

/** Mesma chave e cache para a tela da praia, o mapa e pontos tocados no mapa. */
export function forecastQuery(spot: Spot, mock: boolean) {
  return queryOptions({
    queryKey: ["forecast", spot.id, mock ? "mock" : "live"],
    queryFn: ({ signal }) => {
      if (mock) return buildMock(spot, formatInTimeZone(Date.now(), spot.tz, "yyyy-MM-dd"));
      return fetchForecast(spot, signal);
    },
    staleTime: FORECAST_STALE_MS,
  });
}

/** Previsão da praia. Com `mock`, usa dados de teste (?mock=1). */
export function useForecast(spotId: string, mock: boolean) {
  return useQuery(forecastQuery(getSpot(spotId), mock));
}

/** Previsão de várias praias (mapa). Reaproveita o cache de cada uma. */
export function useAllForecasts(spots: Spot[], mock: boolean) {
  return useQueries({ queries: spots.map((s) => forecastQuery(s, mock)) });
}
