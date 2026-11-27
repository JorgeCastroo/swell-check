import { usePrefs } from "@/store/prefs";
import type { Spot, SpotCalibration } from "./types";

export const SPOTS: Spot[] = [
  { id: "jaguaribe", name: "Jaguaribe", region: "Salvador, BA", lat: -12.9577, lon: -38.3896, facing: 150, exposure: 1.0, tz: "America/Bahia" },
  { id: "itapua", name: "Itapuã", region: "Salvador, BA", lat: -12.9565, lon: -38.3535, facing: 145, exposure: 1.0, tz: "America/Bahia" },
  { id: "stella-maris", name: "Stella Maris", region: "Salvador, BA", lat: -12.9405, lon: -38.3315, facing: 130, exposure: 1.05, tz: "America/Bahia" },
  { id: "flamengo", name: "Flamengo", region: "Salvador, BA", lat: -12.9255, lon: -38.3165, facing: 130, exposure: 1.05, tz: "America/Bahia" },
  { id: "ipitanga", name: "Ipitanga", region: "Lauro de Freitas, BA", lat: -12.8945, lon: -38.2985, facing: 125, exposure: 1.0, tz: "America/Bahia" },
  { id: "busca-vida", name: "Busca Vida", region: "Camaçari, BA", lat: -12.8625, lon: -38.2595, facing: 125, exposure: 1.05, tz: "America/Bahia" },
  { id: "frances", name: "Praia do Francês", region: "Marechal Deodoro, AL", lat: -9.7712, lon: -35.8385, facing: 110, exposure: 1.0, tz: "America/Maceio" },
];

/** Praias cadastradas + as que o usuário salvou no mapa. */
export function allSpots(custom: Spot[] = usePrefs.getState().customSpots): Spot[] {
  return [...SPOTS, ...custom];
}

/** Hook: lista de praias que reage quando o usuário salva uma nova. */
export function useSpots(): Spot[] {
  const custom = usePrefs((s) => s.customSpots);
  return allSpots(custom);
}

export function getSpot(id: string): Spot {
  return allSpots().find((s) => s.id === id) ?? SPOTS[0];
}

/** Distância em km entre dois pontos (haversine). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Praias ordenadas pela distância até a posição. */
export function spotsByDistance(lat: number, lon: number, list: Spot[] = SPOTS): { spot: Spot; km: number }[] {
  return list.map((spot) => ({ spot, km: distanceKm(lat, lon, spot.lat, spot.lon) })).sort((a, b) => a.km - b.km);
}

/** Aplica a calibração do usuário (Fase 5) sobre a praia. */
export function withCalibration(spot: Spot, calibration?: SpotCalibration): Spot {
  if (!calibration) return spot;
  return {
    ...spot,
    facing: calibration.facing ?? spot.facing,
    exposure: calibration.exposure ?? spot.exposure,
  };
}
