/**
 * Orientação da praia a partir da linha da costa do OpenStreetMap.
 * Convenção do OSM: em `natural=coastline` a terra fica à ESQUERDA e o mar à
 * DIREITA de quem anda na ordem dos nós. Então a praia olha para
 * (rumo do trecho + 90°).
 */

export type LatLon = { lat: number; lon: number };

const DEG = Math.PI / 180;

/** Rumo (0 = norte, sentido horário) de a para b. */
export function bearing(a: LatLon, b: LatLon): number {
  const φ1 = a.lat * DEG;
  const φ2 = b.lat * DEG;
  const Δλ = (b.lon - a.lon) * DEG;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return ((Math.atan2(y, x) / DEG) % 360 + 360) % 360;
}

/** Ponto mais próximo de p no segmento a–b (aproximação plana, ok para poucos km). */
function nearestOnSegment(p: LatLon, a: LatLon, b: LatLon): { point: LatLon; d2: number } {
  const k = Math.cos(p.lat * DEG); // encolhe a longitude
  const ax = a.lon * k, ay = a.lat, bx = b.lon * k, by = b.lat, px = p.lon * k, py = p.lat;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const x = ax + t * dx, y = ay + t * dy;
  return { point: { lat: y, lon: x / k }, d2: (px - x) ** 2 + (py - y) ** 2 };
}

export interface CoastFit {
  /** Para onde a praia olha (graus). */
  facing: number;
  /** Ponto na linha da costa mais perto do toque. */
  snapped: LatLon;
  /** Distância do toque até a costa, em km. */
  km: number;
}

/**
 * Acha o trecho de costa mais perto e devolve a orientação. Usa a média dos
 * trechos vizinhos (~300 m) para não pegar o rumo de uma pedra ou píer.
 */
export function facingFromCoastline(p: LatLon, ways: LatLon[][]): CoastFit | null {
  let best: { way: LatLon[]; i: number; point: LatLon; d2: number } | null = null;
  for (const way of ways) {
    for (let i = 0; i < way.length - 1; i++) {
      const r = nearestOnSegment(p, way[i], way[i + 1]);
      if (!best || r.d2 < best.d2) best = { way, i, ...r };
    }
  }
  if (!best) return null;

  // Rumo médio (vetorial) dos trechos num raio de ~300 m ao redor do ponto.
  let sx = 0, sy = 0;
  for (let j = 0; j < best.way.length - 1; j++) {
    const a = best.way[j], b = best.way[j + 1];
    const mid = { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 };
    if (j !== best.i && kmBetween(mid, best.point) > 0.3) continue;
    const w = kmBetween(a, b);
    const θ = bearing(a, b) * DEG;
    sx += Math.sin(θ) * w;
    sy += Math.cos(θ) * w;
  }
  const along = ((Math.atan2(sx, sy) / DEG) % 360 + 360) % 360;
  return { facing: Math.round((along + 90) % 360), snapped: best.point, km: kmBetween(p, best.point) };
}

export function kmBetween(a: LatLon, b: LatLon): number {
  const dφ = (b.lat - a.lat) * DEG;
  const dλ = (b.lon - a.lon) * DEG;
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dλ / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Servidores públicos do Overpass; costumam ficar lotados, então tenta em sequência. */
const OVERPASS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

/** Linhas de costa num raio (m) em volta do ponto. */
export async function fetchCoastline(p: LatLon, radiusM = 3000, signal?: AbortSignal): Promise<LatLon[][]> {
  const q = `[out:json][timeout:12];way(around:${radiusM},${p.lat.toFixed(5)},${p.lon.toFixed(5)})[natural=coastline];out geom;`;
  for (const url of OVERPASS) {
    try {
      const timeout = AbortSignal.timeout(15_000);
      const res = await fetch(`${url}?data=${encodeURIComponent(q)}`, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: { geometry?: LatLon[] }[] };
      return (json.elements ?? []).flatMap((e) => (e.geometry?.length ? [e.geometry] : []));
    } catch (err) {
      if (signal?.aborted) throw err;
    }
  }
  throw new Error("Overpass indisponível");
}
