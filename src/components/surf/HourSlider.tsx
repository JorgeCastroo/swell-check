"use client";

import { Slider as SliderPrimitive } from "radix-ui";
import { RATE_COLOR } from "@/lib/colors";
import { hourLabel } from "@/lib/format";
import { isSurfHour } from "@/lib/surf";
import type { RateKey } from "@/lib/types";
import { cn } from "@/lib/utils";

interface HourSliderProps {
  /** Horas do dia escolhido, em ordem, com a nota de cada uma. */
  hours: { time: string; rate: RateKey; rateLabel: string }[];
  activeTime: string;
  onSelect: (time: string) => void;
}

/** Arraste para ver o status de qualquer hora do dia. A trilha mostra a nota hora a hora. */
export function HourSlider({ hours, activeTime, onSelect }: HourSliderProps) {
  if (hours.length < 2) return null;
  const index = Math.max(0, hours.findIndex((h) => h.time === activeTime));
  const current = hours[index];
  const ticks = hours.filter((h) => Number(h.time.slice(11, 13)) % 6 === 0);

  return (
    <div className="space-y-1">
      <SliderPrimitive.Root
        value={[index]}
        min={0}
        max={hours.length - 1}
        step={1}
        onValueChange={([i]) => hours[i] && onSelect(hours[i].time)}
        aria-label="Hora do dia"
        className="relative flex h-11 w-full touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative flex h-2 grow gap-px overflow-hidden rounded-full">
          {hours.map((h) => (
            <span
              key={h.time}
              className={cn("h-full flex-1", !isSurfHour(h.time) && "opacity-35")}
              style={{ backgroundColor: RATE_COLOR[h.rate] }}
            />
          ))}
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-valuetext={`${hourLabel(current.time)}, ${current.rateLabel}`}
          className="block size-7 rounded-full border-4 border-abyss bg-foam shadow-md outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        />
      </SliderPrimitive.Root>
      <div className="relative h-4 text-[11px] text-mist tabular-nums" aria-hidden>
        {ticks.map((t) => {
          const i = hours.indexOf(t);
          return (
            <span
              key={t.time}
              className="absolute -translate-x-1/2"
              style={{ left: `calc(14px + (100% - 28px) * ${i / (hours.length - 1)})` }}
            >
              {hourLabel(t.time)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
