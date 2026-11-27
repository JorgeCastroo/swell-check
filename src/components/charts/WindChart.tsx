"use client";

import { Navigation2 } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { WIND_COLOR } from "@/lib/colors";
import { WIND_UNIT_LABEL } from "@/lib/format";
import type { WindKind } from "@/lib/types";
import type { WindUnit } from "@/store/prefs";
import { axisProps, hourTicks, onChartClick, tooltipLabel, xAxisProps, type ChartSelectProps } from "./shared";

export interface WindRow {
  time: string;
  speed: number | null;
  gust: number | null;
  dir: number | null;
  kind: WindKind;
}

interface WindChartProps extends ChartSelectProps {
  rows: WindRow[];
  unit: WindUnit;
}

interface DotProps {
  cx?: number;
  cy?: number;
  index?: number;
  payload?: WindRow;
}

/** Seta lucide girada (para onde o vento vai) e colorida pelo tipo, a cada 2 horas. */
function ArrowDot({ cx, cy, index = 0, payload }: DotProps) {
  if (cx == null || cy == null || !payload || payload.dir == null || index % 2 !== 0) return <g key={index} />;
  const y = cy - 12;
  return (
    <g key={index} transform={`rotate(${payload.dir + 180} ${cx} ${y})`}>
      <Navigation2
        x={cx - 6}
        y={y - 6}
        width={12}
        height={12}
        strokeWidth={2.25}
        color={WIND_COLOR[payload.kind]}
        fill="currentColor"
      />
    </g>
  );
}

export function WindChart({ rows, unit, activeTime, onSelect }: WindChartProps) {
  const config = {
    speed: { label: `Vento (${WIND_UNIT_LABEL[unit]})`, color: "var(--color-sea)" },
    gust: { label: "Rajada", color: "var(--color-mist)" },
  } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <ComposedChart data={rows} margin={{ top: 24, right: 8, left: -20, bottom: 0 }} onClick={onChartClick(rows, onSelect)}>
        <defs>
          <linearGradient id="windFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-speed)" stopOpacity={0.45} />
            <stop offset="100%" stopColor="var(--color-speed)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--color-line)" />
        <XAxis {...xAxisProps} ticks={hourTicks(rows)} />
        <YAxis {...axisProps} width={44} allowDecimals={false} />
        <ChartTooltip cursor={{ stroke: "var(--color-line)" }} content={<ChartTooltipContent labelFormatter={tooltipLabel} />} />
        <ReferenceLine x={activeTime} stroke="var(--color-coral)" strokeWidth={2} />
        <Area
          dataKey="speed"
          type="monotone"
          stroke="var(--color-speed)"
          strokeWidth={2}
          fill="url(#windFill)"
          dot={(p: DotProps) => <ArrowDot key={p.index} {...p} />}
          activeDot={{ r: 4 }}
          isAnimationActive={false}
        />
        <Line dataKey="gust" type="monotone" stroke="var(--color-gust)" strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </ComposedChart>
    </ChartContainer>
  );
}
