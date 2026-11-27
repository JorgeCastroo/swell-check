/**
 * Busca de lugares pelo Nominatim (OpenStreetMap). Grátis, sem chave, mas com
 * limite de 1 pedido por segundo: só chamar quando o usuário confirma.
 */
import type { LatLon } from "./coast";

const NOMINATIM = "https://nominatim.openstreetmap.org";

export interface Place extends LatLon {
  name: string;
  detail: string;
}

interface NominatimResult {
  category?: string;
  type?: string;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  address?: Record<string, string>;
}

function short(r: NominatimResult): Place {
  const a = r.address ?? {};
  const name = r.name || a.suburb || a.neighbourhood || a.city || r.display_name.split(",")[0];
  const detail = [a.city ?? a.town ?? a.village, a.state].filter(Boolean).join(", ");
  return { lat: Number(r.lat), lon: Number(r.lon), name, detail };
}

/** Lugares no Brasil com esse nome. */
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    countrycodes: "br",
    limit: "6",
    "accept-language": "pt-BR",
  });
  const res = await fetch(`${NOMINATIM}/search?${params}`, { signal });
  if (!res.ok) throw new Error(`Busca falhou (${res.status})`);
  return ((await res.json()) as NominatimResult[]).map(short);
}

/** Nome do bairro/praia de um ponto (para batizar um ponto tocado no mapa). */
export async function placeName(p: LatLon, signal?: AbortSignal): Promise<Place | null> {
  const params = new URLSearchParams({
    lat: p.lat.toFixed(5),
    lon: p.lon.toFixed(5),
    format: "jsonv2",
    addressdetails: "1",
    zoom: "16",
    "accept-language": "pt-BR",
  });
  const res = await fetch(`${NOMINATIM}/reverse?${params}`, { signal });
  if (!res.ok) return null;
  const json = (await res.json()) as NominatimResult & { error?: string };
  if (json.error) return null;
  const place = short(json);
  // No reverso o "name" costuma ser a rua; prefere a praia ou o bairro.
  const a = json.address ?? {};
  if (json.category === "natural" || json.type === "beach") return place;
  if (a.beach) return { ...place, name: a.beach };
  const area = a.suburb ?? a.neighbourhood ?? a.quarter;
  return area ? { ...place, name: `Praia em ${area}` } : place;
}
