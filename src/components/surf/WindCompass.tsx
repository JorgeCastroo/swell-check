"use client";

import { Cell, Pie, PieChart } from "recharts";
import { WIND_COLOR } from "@/lib/colors";
import { WIND_LABEL, compassLabel, compassSector, windKind } from "@/lib/surf";
import type { WindKind } from "@/lib/types";
import { DirIcon } from "./DirIcon";

const SECTORS = Array.from({ length: 16 }, (_, i) => ({ i, value: 1 }));

interface WindCompassProps {
  facing: number;
  windDir: number | null;
  kind: WindKind;
  size?: number;
}

/**
 * Anel de 16 fatias (Recharts) com o tipo de vento de cada direção em relação
 * à praia. A fatia de onde o vento vem acende; a seta aponta para onde ele vai.
 */
export function WindCompass({ facing, windDir, kind, size = 112 }: WindCompassProps) {
  const active = windDir == null || kind === "calm" ? -1 : compassSector(windDir);
  const c = size / 2;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        windDir == null
          ? "Sem dado de vento"
          : `Vento de ${compassLabel(windDir)} (${Math.round(windDir)}°): ${WIND_LABEL[kind].toLowerCase()}`
      }
    >
      <PieChart width={size} height={size} style={{ pointerEvents: "none" }}>
        <Pie
          data={SECTORS}
          dataKey="value"
          cx="50%"
          cy="50%"
          startAngle={90 + 11.25}
          endAngle={90 + 11.25 - 360}
          innerRadius={size * 0.38}
          outerRadius={size * 0.46}
          paddingAngle={3}
          stroke="none"
          isAnimationActive={false}
        >
          {SECTORS.map((s) => (
            <Cell key={s.i} fill={WIND_COLOR[windKind(10, s.i * 22.5, facing)]} fillOpacity={s.i === active ? 1 : 0.2} />
          ))}
        </Pie>
      </PieChart>
      <span className="absolute -translate-x-1/2 text-[10px] font-medium text-mist" style={{ left: c, top: size * 0.17 }}>
        N
      </span>
      <div className="absolute inset-0 grid place-items-center">
        {kind === "calm" ? (
          <span className="text-xs text-mist">calmo</span>
        ) : (
          <DirIcon deg={windDir} className="size-8 text-foam" />
        )}
      </div>
    </div>
  );
}
