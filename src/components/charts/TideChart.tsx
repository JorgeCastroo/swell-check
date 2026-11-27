"use client";

import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { hourLabel } from "@/lib/format";
import type { TideEvent } from "@/lib/types";
import { axisProps, hourTicks, onChartClick, tooltipLabel, xAxisProps, type ChartSelectProps } from "./shared";

export interface TideRow {
  time: string;
  level: number | null;
}

interface TideChartProps extends ChartSelectProps {
  rows: TideRow[];
  events: TideEvent[];
}

const config = {
  level: { label: "Nível (m)", color: "var(--color-swell)" },
} satisfies ChartConfig;

export function TideChart({ rows, events, activeTime, onSelect }: TideChartProps) {
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <AreaChart data={rows} margin={{ top: 28, right: 8, left: -8, bottom: 0 }} onClick={onChartClick(rows, onSelect)}>
        <defs>
          <linearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-level)" stopOpacity={0.55} />
            <stop offset="100%" stopColor="var(--color-level)" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--color-line)" />
        <XAxis {...xAxisProps} ticks={hourTicks(rows)} />
        <YAxis {...axisProps} width={44} domain={[(min: number) => Math.floor((min - 0.3) * 2) / 2, (max: number) => Math.ceil((max + 0.3) * 2) / 2]} tickFormatter={(v: number) => v.toFixed(1).replace(".", ",").replace("-", "−")} />
        <ChartTooltip cursor={{ stroke: "var(--color-line)" }} content={<ChartTooltipContent labelFormatter={tooltipLabel} />} />
        <ReferenceLine x={activeTime} stroke="var(--color-coral)" strokeWidth={2} />
        <Area dataKey="level" baseValue="dataMin" type="monotone" stroke="var(--color-level)" strokeWidth={2} fill="url(#tideFill)" isAnimationActive={false} />
        {events.map((e) => (
          <ReferenceDot
            key={e.time}
            x={e.time}
            y={e.level}
            r={4}
            fill={e.type === "high" ? "var(--color-sea)" : "var(--color-sand)"}
            stroke="var(--color-abyss)"
            label={{
              value: `${e.type === "high" ? "Cheia" : "Seca"} ${hourLabel(e.time)}`,
              position: e.type === "high" ? "top" : "bottom",
              fill: "var(--color-foam)",
              fontSize: 11,
            }}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  );
}
