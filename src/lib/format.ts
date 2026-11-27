/** Formatação e conversão de unidades para a interface (pt-BR). Sem regras de surf. */
import type { SizeUnit, WindUnit } from "@/store/prefs";

const nf = (digits: number) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function fmt(n: number | null | undefined, digits = 0): string {
  if (n == null || !Number.isFinite(n)) return "–";
  return nf(digits).format(n);
}

export const KMH_PER_KN = 1.852;
export const FT_PER_M = 3.2808;

export function windValue(kmh: number | null, unit: WindUnit): number | null {
  if (kmh == null) return null;
  return unit === "kn" ? kmh / KMH_PER_KN : kmh;
}

export function windText(kmh: number | null, unit: WindUnit): string {
  return fmt(windValue(kmh, unit), 0);
}

export const WIND_UNIT_LABEL: Record<WindUnit, string> = { kmh: "km/h", kn: "nós" };

export function sizeValue(m: number | null, unit: SizeUnit): number | null {
  if (m == null) return null;
  return unit === "ft" ? m * FT_PER_M : m;
}

/** Tamanho com casas adequadas à unidade. */
export function sizeText(m: number | null, unit: SizeUnit): string {
  return fmt(sizeValue(m, unit), unit === "ft" ? 0 : 1);
}

export function sizeRangeText(min: number, max: number, unit: SizeUnit): string {
  const a = sizeText(min, unit);
  const b = sizeText(max, unit);
  return a === b ? a : `${a}–${b}`;
}

export const SIZE_UNIT_LABEL: Record<SizeUnit, string> = { m: "m", ft: "pés" };

/** "2026-11-26T06:00" → "6h" */
export function hourLabel(time: string): string {
  return `${Number(time.slice(11, 13))}h`;
}

/** "2026-11-26T06:12" → "06:12" */
export function clockLabel(time: string | null): string {
  return time ? time.slice(11, 16) : "–";
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** "2026-11-26" → "Qui 26" (dia da semana calculado sem fuso). */
export function dayLabel(date: string, today: string): string {
  if (date === today) return "Hoje";
  const [y, m, d] = date.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[wd]} ${d}`;
}

/** Texto para busca: sem acento e minúsculo ("Itapuã" → "itapua"). */
export function normalizeText(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
