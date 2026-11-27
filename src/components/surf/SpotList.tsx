"use client";

import { Check } from "lucide-react";
import { fmt } from "@/lib/format";
import type { Spot } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SpotListProps {
  items: { spot: Spot; km?: number }[];
  selectedId?: string;
  onSelect: (id: string) => void;
  /** Ação à direita de cada linha (ex.: favoritar). */
  trailing?: (spot: Spot) => React.ReactNode;
}

/** Lista simples de praias, com distância quando a localização é conhecida. */
export function SpotList({ items, selectedId, onSelect, trailing }: SpotListProps) {
  return (
    <ul className="divide-y divide-line">
      {items.map(({ spot, km }) => {
        const selected = spot.id === selectedId;
        return (
          <li key={spot.id} className="flex items-center">
            <button
              type="button"
              onClick={() => onSelect(spot.id)}
              className="flex min-h-15 flex-1 items-center gap-3 py-3 text-left active:opacity-70"
            >
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-base font-medium", selected ? "text-foam" : "text-foam/90")}>
                  {spot.name}
                </span>
                <span className="block truncate text-sm text-mist">
                  {spot.region}
                  {km != null && <span className="tabular-nums"> · {km < 10 ? fmt(km, 1) : fmt(km, 0)} km</span>}
                </span>
              </span>
              {selected && <Check className="size-5 shrink-0 text-foam" strokeWidth={2.25} aria-label="Selecionada" />}
            </button>
            {trailing?.(spot)}
          </li>
        );
      })}
    </ul>
  );
}
