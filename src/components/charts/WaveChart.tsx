"use client";

import { Bar, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { RATE_COLOR } from "@/lib/colors";
import { SIZE_UNIT_LABEL } from "@/lib/format";
import type { RateKey } from "@/lib/types";
import type { SizeUnit } from "@/store/prefs";
import { axisProps, hourTicks, onChartClick, tooltipLabel, xAxisProps, type ChartSelectProps } from "./shared";

export interface WaveRow {
  time: string;
  /** Tamanho na praia, já na unidade escolhida. */
  size: number;
  period: number | null;
  rate: RateKey;
}

interface WaveChartProps extends ChartSelectProps {
  rows: WaveRow[];
  unit: SizeUnit;
}

export function WaveChart({ rows, unit, activeTime, onSelect }: WaveChartProps) {
  const config = {
    size: { label: `Na praia (${SIZE_UNIT_LABEL[unit]})`, color: "var(--color-sea)" },
    period: { label: "Período (s)", color: "var(--color-sand)" },
  } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <ComposedChart data={rows} margin={{ top: 16, right: -12, left: -20, bottom: 0 }} onClick={onChartClick(rows, onSelect)}>
        <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--color-line)" />
        <XAxis {...xAxisProps} ticks={hourTicks(rows)} />
        <YAxis {...axisProps} yAxisId="size" width={44} tickFormatter={(v: number) => (unit === "ft" ? String(Math.round(v)) : v.toFixed(1).replace(".", ","))} />
        <YAxis {...axisProps} yAxisId="period" orientation="right" width={36} domain={[0, "dataMax + 2"]} allowDecimals={false} />
        <ChartTooltip cursor={{ fill: "var(--color-reef)", opacity: 0.5 }} content={<ChartTooltipContent labelFormatter={tooltipLabel} />} />
        <ReferenceLine yAxisId="size" x={activeTime} stroke="var(--color-coral)" strokeWidth={2} />
        <Bar yAxisId="size" dataKey="size" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {rows.map((r) => (
            <Cell key={r.time} fill={RATE_COLOR[r.rate]} fillOpacity={r.time === activeTime ? 1 : 0.75} />
          ))}
        </Bar>
        <Line yAxisId="period" dataKey="period" type="monotone" stroke="var(--color-period)" strokeWidth={2} dot={false} isAnimationActive={false} />
      </ComposedChart>
    </ChartContainer>
  );
}
