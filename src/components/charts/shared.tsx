import { hourLabel } from "@/lib/format";

export interface ChartSelectProps {
  activeTime: string;
  onSelect: (time: string) => void;
}

/** Ticks a cada 3 horas. */
export function hourTicks(rows: { time: string }[]): string[] {
  return rows.filter((r) => Number(r.time.slice(11, 13)) % 3 === 0).map((r) => r.time);
}

/** Handler de clique do Recharts 3 → hora da linha clicada. */
export function onChartClick<T extends { time: string }>(rows: T[], onSelect: (t: string) => void) {
  return (state: { activeTooltipIndex?: unknown } | null | undefined) => {
    const i = Number(state?.activeTooltipIndex);
    if (Number.isInteger(i) && rows[i]) onSelect(rows[i].time);
  };
}

export const axisProps = {
  tickLine: false,
  axisLine: false,
  tickMargin: 6,
  fontSize: 11,
} as const;

export const xAxisProps = {
  ...axisProps,
  dataKey: "time",
  tickFormatter: hourLabel,
  interval: 0 as const,
};

export function tooltipLabel(_: unknown, payload: readonly { payload?: { time?: string } }[] | undefined) {
  const t = payload?.[0]?.payload?.time;
  return t ? hourLabel(t) : "";
}
