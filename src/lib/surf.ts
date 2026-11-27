/**
 * Regras de surf do Swell Check (PLANO.md, seção 4).
 * Só funções puras: nada de React, fetch ou relógio aqui.
 * Direções seguem o padrão meteorológico: o número diz DE ONDE VEM.
 */
import type {
  Assessment,
  HourPoint,
  RateKey,
  Spot,
  SurfSize,
  SwellComponent,
  SwellEntry,
  SwellEvent,
  TideEvent,
  TideTrend,
  WindKind,
} from "./types";

const DEG = Math.PI / 180;

export const CALM_WIND_KMH = 7;
export const SURF_HOUR_START = 5;
export const SURF_HOUR_END = 18;

/** Normaliza para 0–360. */
export function normDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Menor diferença angular entre duas direções (0–180). */
export function angleDiff(a: number, b: number): number {
  const d = Math.abs(normDeg(a) - normDeg(b));
  return d > 180 ? 360 - d : d;
}

/* ───────────── Vento ───────────── */

export function windKind(speedKmh: number, fromDeg: number, facing: number): WindKind {
  if (speedKmh < CALM_WIND_KMH) return "calm";
  const d = angleDiff(fromDeg, facing + 180);
  if (d <= 50) return "offshore";
  if (d <= 130) return "cross";
  return "onshore";
}

/** Peso do vento (0 a 1). */
export function windQuality(kind: WindKind, speedKmh: number): number {
  switch (kind) {
    case "calm":
      return 1;
    case "offshore":
      if (speedKmh <= 20) return 1;
      if (speedKmh <= 30) return 0.75;
      return 0.5;
    case "cross":
      if (speedKmh <= 10) return 0.8;
      if (speedKmh <= 16) return 0.55;
      if (speedKmh <= 24) return 0.3;
      return 0.15;
    case "onshore":
      if (speedKmh <= 10) return 0.6;
      if (speedKmh <= 15) return 0.35;
      if (speedKmh <= 22) return 0.15;
      return 0.05;
  }
}

export const WIND_LABEL: Record<WindKind, string> = {
  offshore: "Terral",
  cross: "Lateral",
  onshore: "Maral",
  calm: "Sem vento",
};

/* ───────────── Ondulação e tamanho ───────────── */

/** A ondulação entra? Pela diferença entre a direção dela e o facing. */
export function swellExposure(fromDeg: number, facing: number): SwellEntry {
  const d = angleDiff(fromDeg, facing);
  if (d <= 35) return "front";
  if (d <= 75) return "side";
  if (d < 100) return "little";
  return "blocked";
}

export const SWELL_ENTRY_LABEL: Record<SwellEntry, string> = {
  front: "Entra de frente",
  side: "Entra de lado",
  little: "Entra pouco",
  blocked: "Bloqueada",
};

/** Contribuição de uma componente na praia, em metros (antes do exposure). */
export function swellAtBeach(c: SwellComponent, facing: number): number {
  if (c.height == null || c.direction == null || c.period == null) return 0;
  if (c.height <= 0) return 0;
  const angle = angleDiff(c.direction, facing);
  if (angle >= 100) return 0;
  const cos = Math.cos(0.9 * angle * DEG);
  if (cos <= 0) return 0;
  return c.height * (0.2 + 0.05 * c.period) * Math.sqrt(cos);
}

/** Quanto uma componente sozinha entrega na praia (com exposure). */
export function componentAtBeach(c: SwellComponent, spot: Pick<Spot, "facing" | "exposure">): number {
  return swellAtBeach(c, spot.facing) * spot.exposure;
}

const BODY_SCALE: [number, string][] = [
  [0.2, "Flat"],
  [0.4, "Canela"],
  [0.6, "Joelho"],
  [0.9, "Cintura"],
  [1.2, "Peito"],
  [1.5, "Ombro"],
  [1.9, "Cabeça"],
  [2.5, "Meio metro acima"],
];

export function bodyLabel(meters: number): string {
  for (const [limit, label] of BODY_SCALE) if (meters < limit) return label;
  return "Grande";
}

/** Níveis da barra de corpo (canela → cabeça), com o limite inferior de cada um. */
export const BODY_LEVELS = [
  { label: "Canela", from: 0.2 },
  { label: "Joelho", from: 0.4 },
  { label: "Cintura", from: 0.6 },
  { label: "Peito", from: 0.9 },
  { label: "Ombro", from: 1.2 },
  { label: "Cabeça", from: 1.5 },
] as const;

/** Nome do tamanho na língua do surf (limite superior de cada nível, em metros). */
const SIZE_NAMES: [number, string][] = [
  [0.2, "Flat"],
  [0.35, "Marola"],
  [0.5, "Merreca"],
  [0.65, "Meio metrinho"],
  [0.85, "Meio metrão"],
  [1.2, "Um metro"],
  [1.6, "Metro e meio"],
  [2.2, "Dois metros"],
];

export function sizeName(meters: number): string {
  for (const [limit, label] of SIZE_NAMES) if (meters < limit) return label;
  return "Grande";
}

/** Tamanho que chega na praia. */
export function surfSize(hour: Pick<HourPoint, "swell1" | "swell2" | "windWave" | "wave">, spot: Pick<Spot, "facing" | "exposure">): SurfSize {
  const parts = [hour.swell1, hour.swell2, hour.windWave];
  const hasParts = parts.some((p) => p.height != null);
  // Sem componentes separadas, usa a onda total como única componente.
  const comps = hasParts ? parts : [hour.wave];
  const sumSq = comps.reduce((acc, c) => acc + swellAtBeach(c, spot.facing) ** 2, 0);
  const total = Math.sqrt(sumSq) * spot.exposure;
  return { total, min: total * 0.8, max: total * 1.25, body: bodyLabel(total), name: sizeName(total) };
}

/* ───────────── Nota ───────────── */

/** Interpolação linear numa tabela [x, y] ordenada por x. */
function interpolate(x: number, table: readonly (readonly [number, number])[]): number {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    if (x <= x1) {
      const [x0, y0] = table[i - 1];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return table[table.length - 1][1];
}

/** Peso do tamanho: cresce aos poucos até 2 m (meio metro não é mais "tamanho cheio"). */
export const SIZE_CURVE = [
  [0.2, 0],
  [0.3, 0.15],
  [0.5, 0.45],
  [0.8, 0.65],
  [1.2, 0.82],
  [1.6, 0.93],
  [2.0, 1],
  [2.8, 1],
  [3.5, 0.8],
  [4.5, 0.6],
] as const;

/** Peso do período do swell principal. */
export const PERIOD_CURVE = [
  [6, 0.3],
  [8, 0.55],
  [10, 0.75],
  [12, 0.9],
  [14, 1],
] as const;

export function sizeFactor(meters: number): number {
  return interpolate(meters, SIZE_CURVE);
}

export function periodFactor(seconds: number | null): number {
  if (seconds == null) return PERIOD_CURVE[0][1];
  return interpolate(seconds, PERIOD_CURVE);
}

/** Nota de 0 a 10. Épico exige tamanho, período longo e vento bom ao mesmo tempo. */
export function rate(sizeMeters: number, periodSeconds: number | null, windQ: number): number {
  return 10 * sizeFactor(sizeMeters) * (0.4 + 0.6 * periodFactor(periodSeconds)) * (0.25 + 0.75 * windQ);
}

const RATE_SCALE: [number, RateKey, string][] = [
  [1, "flat", "Flat"],
  [3, "poor", "Ruim"],
  [4.5, "weak", "Fraco"],
  [6, "fair", "Regular"],
  [7.5, "good", "Bom"],
  [9, "great", "Muito bom"],
];

/**
 * Nota do dia: média das 4 melhores horas de surf. Um único horário bom
 * não faz o dia ser épico; precisa de uma janela.
 */
export function dayScore(items: { time: string; score: number }[]): number | null {
  const scores = items
    .filter((i) => isSurfHour(i.time))
    .map((i) => i.score)
    .sort((a, b) => b - a)
    .slice(0, 4);
  if (!scores.length) return null;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

export function rateLabel(score: number): { key: RateKey; label: string } {
  for (const [limit, key, label] of RATE_SCALE) if (score < limit) return { key, label };
  return { key: "epic", label: "Épico" };
}

/** Avaliação completa de uma hora para uma praia. */
export function assessHour(hour: HourPoint, spot: Spot): Assessment {
  const size = surfSize(hour, spot);
  const speed = hour.windSpeed ?? 0;
  const kind = windKind(speed, hour.windDirection ?? 0, spot.facing);
  const windQ = windQuality(kind, speed);
  const period = hour.swell1.period ?? hour.wave.period;
  const score = rate(size.total, period, windQ);
  const { key, label } = rateLabel(score);
  const mainDir = hour.swell1.direction ?? hour.wave.direction;
  return {
    time: hour.time,
    size,
    windKind: kind,
    windQuality: windQ,
    score,
    rate: key,
    rateLabel: label,
    swellEntry: mainDir == null ? null : swellExposure(mainDir, spot.facing),
  };
}

/* ───────────── Horários ───────────── */

/** Hora (0–23) de um time local "yyyy-MM-ddTHH:mm". */
export function hourOf(time: string): number {
  return Number(time.slice(11, 13));
}

export function dateOf(time: string): string {
  return time.slice(0, 10);
}

export function isSurfHour(time: string): boolean {
  const h = hourOf(time);
  return h >= SURF_HOUR_START && h <= SURF_HOUR_END;
}

/** Maior nota a partir de `fromTime` (inclusive), só nas horas de surf. */
export function bestHour<T extends { time: string; score: number }>(items: T[], fromTime: string): T | null {
  let best: T | null = null;
  for (const it of items) {
    if (it.time < fromTime || !isSurfHour(it.time)) continue;
    if (!best || it.score > best.score) best = it;
  }
  return best;
}

/** Faixa de tamanho de um dia (mín. e máx. do tamanho nas horas de surf). */
export function dayRange(items: { time: string; size: SurfSize }[]): { lo: number; hi: number } | null {
  const surf = items.filter((i) => isSurfHour(i.time));
  if (!surf.length) return null;
  const totals = surf.map((i) => i.size.total);
  return { lo: Math.min(...totals), hi: Math.max(...totals) };
}

/* ───────────── Maré ───────────── */

/** Cheias e secas: máximos e mínimos locais da série horária. */
export function tideEvents(points: { time: string; level: number | null }[]): TideEvent[] {
  const events: TideEvent[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1].level;
    const cur = points[i].level;
    const next = points[i + 1].level;
    if (prev == null || cur == null || next == null) continue;
    if (cur > prev && cur >= next) events.push({ time: points[i].time, level: cur, type: "high" });
    else if (cur < prev && cur <= next) events.push({ time: points[i].time, level: cur, type: "low" });
  }
  return events;
}

/** Enchendo ou secando: compara com a hora seguinte. */
export function tideTrend(points: { level: number | null }[], index: number): TideTrend | null {
  const cur = points[index]?.level;
  const next = points[index + 1]?.level;
  if (cur == null || next == null) return null;
  if (next > cur) return "rising";
  if (next < cur) return "falling";
  return null;
}

/* ───────────── Rosa dos ventos ───────────── */

const COMPASS_16 = ["N", "NNE", "NE", "ENE", "L", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];

export function compassLabel(deg: number): string {
  return COMPASS_16[Math.round(normDeg(deg) / 22.5) % 16];
}

/** Índice (0–15) da fatia da bússola. */
export function compassSector(deg: number): number {
  return Math.round(normDeg(deg) / 22.5) % 16;
}

/* ───────────── Próximos swells ───────────── */

/** Swell de fundo: período a partir disso. Abaixo é ondulação de vento. */
export const GROUNDSWELL_MIN_PERIOD = 8;
/** Quanto o swell precisa entregar na praia para contar. */
export const SWELL_EVENT_MIN_BEACH = 0.3;
/** Mínimo de horas para virar um swell. */
const SWELL_EVENT_MIN_HOURS = 6;
/** Buraco máximo (em horas) dentro do mesmo swell. */
const SWELL_EVENT_MAX_GAP = 12;
/** Buraco máximo (em horas) para um trecho ainda contar como cauda do swell anterior. */
const SWELL_EVENT_TAIL_GAP = 24;
/** Salto de período (para cima) que indica um swell novo chegando. */
const SWELL_EVENT_NEW_ARRIVAL_JUMP = 3;
/** Mudança de direção que separa um swell de outro. */
const SWELL_EVENT_MAX_TURN = 40;

/**
 * Acha as entradas de swell de fundo na previsão. A API troca swell 1 e
 * swell 2 de lugar conforme a energia, então em cada hora usa a partição de
 * período longo que mais entrega na praia, e agrupa horas seguidas com
 * direção parecida.
 */
export function findSwells(
  hours: HourPoint[],
  spot: Pick<Spot, "facing" | "exposure">,
  assessed: { time: string; score: number }[],
): SwellEvent[] {
  type Hit = { i: number; c: Required<{ [K in keyof SwellComponent]: number }>; beach: number };
  const hits: Hit[] = [];
  hours.forEach((h, i) => {
    let best: Hit | null = null;
    for (const c of [h.swell1, h.swell2]) {
      if (c.height == null || c.direction == null || c.period == null || c.period < GROUNDSWELL_MIN_PERIOD) continue;
      const beach = componentAtBeach(c, spot);
      if (beach >= SWELL_EVENT_MIN_BEACH && (!best || beach > best.beach)) {
        best = { i, c: { height: c.height, direction: c.direction, period: c.period }, beach };
      }
    }
    if (best) hits.push(best);
  });

  const runs: Hit[][] = [];
  for (const hit of hits) {
    const run = runs[runs.length - 1];
    const prev = run?.[run.length - 1];
    const sameSwell =
      prev &&
      hit.i - prev.i <= SWELL_EVENT_MAX_GAP &&
      angleDiff(hit.c.direction, run[0].c.direction) <= SWELL_EVENT_MAX_TURN &&
      hit.c.period - prev.c.period < SWELL_EVENT_NEW_ARRIVAL_JUMP;
    if (sameSwell) {
      run.push(hit);
    } else {
      runs.push([hit]);
    }
  }

  // A API oscila entre partições; trechos logo depois, na mesma direção e sem pulo de período, são a cauda do swell.
  const merged: Hit[][] = [];
  for (const run of runs) {
    const prev = merged[merged.length - 1];
    const maxPeriod = (r: Hit[]) => Math.max(...r.map((h) => h.c.period));
    const lastPeriod = (r: Hit[]) => r[r.length - 1].c.period;
    const isTail =
      prev &&
      run[0].i - prev[prev.length - 1].i <= SWELL_EVENT_TAIL_GAP &&
      angleDiff(run[0].c.direction, prev[0].c.direction) <= SWELL_EVENT_MAX_TURN &&
      // Sem pulo de período: é o mesmo swell, não um novo chegando.
      maxPeriod(run) < lastPeriod(prev) + SWELL_EVENT_NEW_ARRIVAL_JUMP;
    if (isTail) prev.push(...run);
    else merged.push(run);
  }

  return merged
    .filter((run) => run.length >= SWELL_EVENT_MIN_HOURS)
    .map((run) => {
      const peak = run.reduce((a, b) => (b.beach > a.beach ? b : a));
      const start = hours[run[0].i].time;
      const end = hours[run[run.length - 1].i].time;

      let bestDay: SwellEvent["bestDay"] = null;
      for (const date of new Set(run.map((r) => dateOf(hours[r.i].time)))) {
        const score = dayScore(assessed.filter((a) => dateOf(a.time) === date));
        if (score != null && (!bestDay || score > bestDay.score)) {
          const { key, label } = rateLabel(score);
          bestDay = { date, score, rate: key, label };
        }
      }

      return {
        start,
        end,
        peak: { time: hours[peak.i].time, ...peak.c, beach: peak.beach },
        maxPeriod: Math.max(...run.map((r) => r.c.period)),
        entry: swellExposure(peak.c.direction, spot.facing),
        bestDay,
      };
    });
}
