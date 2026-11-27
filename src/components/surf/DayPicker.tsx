import { RATE_COLOR } from "@/lib/colors";
import { sizeRangeText } from "@/lib/format";
import type { RateKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { SizeUnit } from "@/store/prefs";

export interface DaySummary {
  date: string;
  label: string;
  lo: number | null;
  hi: number | null;
  /** Nota do dia (melhores horas), se houver horas de surf. */
  rate: { key: RateKey; label: string } | null;
  /** Nota de cada hora de surf, em ordem. */
  rates: { time: string; rate: RateKey }[];
}

interface DayPickerProps {
  days: DaySummary[];
  active: string;
  onSelect: (date: string) => void;
  sizeUnit: SizeUnit;
}

export function DayPicker({ days, active, onSelect, sizeUnit }: DayPickerProps) {
  return (
    <nav aria-label="Dias" className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none]">
      <ul className="flex gap-1">
        {days.map((d) => {
          const selected = d.date === active;
          return (
            <li key={d.date} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(d.date)}
                aria-pressed={selected}
                aria-label={`${d.label}${d.rate ? `, ${d.rate.label}` : ""}`}
                className={cn(
                  "flex w-[4.75rem] flex-col items-start gap-1 rounded-xl px-2.5 py-2 text-left transition-colors",
                  selected ? "bg-deep" : "active:bg-deep",
                )}
              >
                <span className={cn("text-xs", selected ? "font-medium text-foam" : "text-mist")}>{d.label}</span>
                <span className={cn("font-display text-lg leading-none font-semibold tabular-nums", selected ? "text-foam" : "text-foam/80")}>
                  {d.lo != null && d.hi != null ? sizeRangeText(d.lo, d.hi, sizeUnit) : "–"}
                </span>
                <span className="flex items-center gap-1 text-[11px] text-mist">
                  {d.rate && (
                    <>
                      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: RATE_COLOR[d.rate.key] }} />
                      <span className="truncate">{d.rate.label}</span>
                    </>
                  )}
                </span>
                <span className="flex h-1 w-full gap-px overflow-hidden rounded-full" aria-hidden>
                  {d.rates.map((r) => (
                    <span key={r.time} className="h-full flex-1" style={{ backgroundColor: RATE_COLOR[r.rate] }} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
