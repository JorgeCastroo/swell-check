"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import type { LatLon } from "@/lib/coast";
import { resolvePoint } from "@/lib/point";
import { forecastQuery } from "./useForecast";

/** Ponto tocado no mapa → praia (orla + orientação + nome) → previsão. */
export function usePointProbe(point: LatLon | null, mock: boolean) {
  const place = useQuery({
    queryKey: ["point", point?.lat.toFixed(4), point?.lon.toFixed(4)],
    queryFn: point ? ({ signal }) => resolvePoint(point, signal) : skipToken,
    staleTime: Infinity,
    retry: 0,
  });
  const spot = place.data?.spot ?? null;
  const forecast = useQuery(
    spot ? forecastQuery(spot, mock) : { queryKey: ["forecast", "none"], queryFn: skipToken },
  );
  return { place, spot, estimated: place.data?.estimated ?? false, forecast };
}
