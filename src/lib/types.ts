export type WindKind = "offshore" | "cross" | "onshore" | "calm";
export type SwellEntry = "front" | "side" | "little" | "blocked";
export type RateKey = "flat" | "poor" | "weak" | "fair" | "good" | "great" | "epic";
export type TideTrend = "rising" | "falling";

export interface Spot {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  /** Direção para onde a praia olha (o mar), em graus. */
  facing: number;
  /** Multiplicador de tamanho (1 = normal). */
  exposure: number;
  tz: string;
}

export interface SpotCalibration {
  facing?: number;
  exposure?: number;
}

/** Uma componente de ondulação. Direção = de onde vem. */
export interface SwellComponent {
  height: number | null;
  direction: number | null;
  period: number | null;
}

/** Uma hora de previsão (mar + tempo), com `time` no fuso da praia: "2026-11-26T05:00". */
export interface HourPoint {
  time: string;
  wave: SwellComponent;
  swell1: SwellComponent;
  swell2: SwellComponent;
  windWave: SwellComponent;
  seaLevel: number | null;
  waterTemp: number | null;
  /** km/h */
  currentVelocity: number | null;
  /** Para onde vai (exceção à regra). */
  currentDirection: number | null;
  /** km/h */
  windSpeed: number | null;
  windDirection: number | null;
  windGusts: number | null;
  temperature: number | null;
  apparentTemperature: number | null;
  precipProbability: number | null;
  precipitation: number | null;
  cloudCover: number | null;
  uv: number | null;
  isDay: boolean | null;
}

export interface DayInfo {
  /** "2026-11-26" */
  date: string;
  /** "2026-11-26T05:04" */
  sunrise: string | null;
  sunset: string | null;
  uvMax: number | null;
}

export interface Forecast {
  spotId: string;
  hours: HourPoint[];
  days: DayInfo[];
  /** Epoch ms */
  fetchedAt: number;
  tideAvailable: boolean;
  source: "open-meteo" | "mock";
}

export interface SurfSize {
  /** Tamanho estimado na praia, em metros. */
  total: number;
  min: number;
  max: number;
  body: string;
  /** Nome do surf: marola, merreca, meio metrinho... */
  name: string;
}

export interface Assessment {
  time: string;
  size: SurfSize;
  windKind: WindKind;
  windQuality: number;
  score: number;
  rate: RateKey;
  rateLabel: string;
  swellEntry: SwellEntry | null;
}

export interface TideEvent {
  time: string;
  level: number;
  type: "high" | "low";
}

/** Uma entrada de swell de fundo (período longo) detectada na previsão. */
export interface SwellEvent {
  start: string;
  end: string;
  /** Hora em que o swell entrega mais na praia. */
  peak: { time: string; height: number; period: number; direction: number; beach: number };
  /** Maior período durante o swell (costuma ser na chegada). */
  maxPeriod: number;
  entry: SwellEntry;
  /** Melhor dia durante o swell, pela nota do dia (inclui vento). */
  bestDay: { date: string; score: number; rate: RateKey; label: string } | null;
}
