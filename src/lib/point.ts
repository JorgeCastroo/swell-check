/** Transforma um ponto tocado no mapa numa praia com orientação e nome. */
import { type LatLon, facingFromCoastline, fetchCoastline } from "./coast";
import { placeName } from "./geocode";
import { allSpots, spotsByDistance } from "./spots";
import type { Spot } from "./types";

/** Toque mais longe que isso da costa não vale. */
const MAX_KM_FROM_COAST = 3;
/** Se o Overpass cair, usa a orientação de uma praia cadastrada até essa distância. */
const FALLBACK_SPOT_KM = 40;

export class PointError extends Error {}

export interface PointSpot {
  spot: Spot;
  /** Orientação copiada da praia cadastrada mais perto (sem linha de costa). */
  estimated: boolean;
}

export function pointId(p: LatLon): string {
  return `pt-${p.lat.toFixed(4)}_${p.lon.toFixed(4)}`;
}

export async function resolvePoint(p: LatLon, signal?: AbortSignal): Promise<PointSpot> {
  let at = p;
  let facing: number;
  let estimated = false;

  let ways: LatLon[][] | null = null;
  try {
    ways = await fetchCoastline(p, MAX_KM_FROM_COAST * 1000, signal);
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  const fit = ways ? facingFromCoastline(p, ways) : null;
  if (fit && fit.km <= MAX_KM_FROM_COAST) {
    at = fit.snapped;
    facing = fit.facing;
  } else if (ways) {
    throw new PointError("Toque mais perto da orla.");
  } else {
    const near = spotsByDistance(p.lat, p.lon, allSpots())[0];
    if (!near || near.km > FALLBACK_SPOT_KM) throw new PointError("Não deu para achar a orla agora. Tente de novo.");
    facing = near.spot.facing;
    estimated = true;
  }

  const place = await placeName(at, signal).catch(() => null);
  return {
    spot: {
      id: pointId(at),
      name: place?.name ?? "Ponto na orla",
      region: place?.detail || "Ponto escolhido no mapa",
      lat: at.lat,
      lon: at.lon,
      facing,
      exposure: 1,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    estimated,
  };
}
