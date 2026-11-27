/** Cores semânticas como referências aos tokens do globals.css (nunca hex aqui). */
import type { RateKey, WindKind } from "./types";

export const RATE_COLOR: Record<RateKey, string> = {
  flat: "var(--color-rate-flat)",
  poor: "var(--color-rate-poor)",
  weak: "var(--color-rate-weak)",
  fair: "var(--color-rate-fair)",
  good: "var(--color-rate-good)",
  great: "var(--color-rate-great)",
  epic: "var(--color-rate-epic)",
};

export const WIND_COLOR: Record<WindKind, string> = {
  offshore: "var(--color-offshore)",
  cross: "var(--color-cross)",
  onshore: "var(--color-onshore)",
  calm: "var(--color-calm)",
};
