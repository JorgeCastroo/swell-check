import { ChevronRight } from "lucide-react";
import { RATE_COLOR } from "@/lib/colors";
import { SIZE_UNIT_LABEL, dayLabel, hourLabel, sizeText } from "@/lib/format";
import { addDays } from "@/lib/mock";
import { compassLabel, dateOf } from "@/lib/surf";
import type { SwellEntry, SwellEvent } from "@/lib/types";
import type { SizeUnit } from "@/store/prefs";
import { DirIcon } from "./DirIcon";

/** A partir de quantos dias a previsão vira só tendência. */
const TREND_AFTER_DAYS = 5;

const ENTRY: Record<SwellEntry, string> = {
  front: "entra de frente",
  side: "entra de lado",
  little: "entra pouco",
  blocked: "bloqueado",
};

interface NextSwellsProps {
  events: SwellEvent[];
  nowKey: string;
  daysAhead: number;
  sizeUnit: SizeUnit;
  onOpenDay: (date: string) => void;
}

export function NextSwells({ events, nowKey, daysAhead, sizeUnit, onOpenDay }: NextSwellsProps) {
  const today = nowKey.slice(0, 10);
  const upcoming = events.filter((e) => e.end >= nowKey);
  const unit = SIZE_UNIT_LABEL[sizeUnit];

  return (
    <section aria-labelledby="next-swells-title">
      <h2 id="next-swells-title" className="text-sm font-medium text-mist">
        Próximos swells
      </h2>

      {upcoming.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-deep px-4 py-4 text-sm text-mist">
          Nenhum swell de fundo nos próximos {daysAhead} dias. Só ondulação de vento, curta.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {upcoming.map((e) => {
            const startDay = dateOf(e.start);
            const endDay = dateOf(e.end);
            const now = e.start <= nowKey;
            const trend = startDay > addDays(today, TREND_AFTER_DAYS);
            const range =
              startDay === endDay ? dayLabel(startDay, today) : `${dayLabel(startDay, today)} → ${dayLabel(endDay, today)}`;
            const target = e.bestDay?.date ?? dateOf(e.peak.time);

            return (
              <li key={e.start}>
                <button
                  type="button"
                  onClick={() => onOpenDay(target)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-deep p-4 text-left active:bg-reef"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="flex flex-wrap items-center gap-x-2 text-base font-medium text-foam">
                      {range}
                      {now && <span className="rounded-full bg-reef px-2 py-0.5 text-xs font-medium text-sea">rolando agora</span>}
                    </p>
                    <p className="text-sm text-foam tabular-nums">
                      <DirIcon deg={e.peak.direction} className="mr-1 inline-block size-3.5 align-[-2px]" />
                      {compassLabel(e.peak.direction)} · {sizeText(e.peak.height, sizeUnit)} {unit} · {Math.round(e.maxPeriod)} s
                      <span className="text-mist"> · {ENTRY[e.entry]}</span>
                    </p>
                    <p className="text-sm text-mist">
                      Pico {dayLabel(dateOf(e.peak.time), today).toLowerCase()} às {hourLabel(e.peak.time)} · ~
                      {sizeText(e.peak.beach, sizeUnit)} {unit} na praia
                    </p>
                    {e.bestDay && (
                      <p className="flex items-center gap-1.5 text-sm text-mist">
                        <span className="size-2 rounded-full" style={{ backgroundColor: RATE_COLOR[e.bestDay.rate] }} aria-hidden />
                        Melhor dia: {dayLabel(e.bestDay.date, today).toLowerCase()} ({e.bestDay.label.toLowerCase()})
                      </p>
                    )}
                    {trend && <p className="text-xs text-mist/80">Previsão longa: tendência, pode mudar.</p>}
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-mist" strokeWidth={2.25} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
