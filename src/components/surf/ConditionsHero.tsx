import { WIND_COLOR } from "@/lib/colors";
import { SIZE_UNIT_LABEL, WIND_UNIT_LABEL, sizeRangeText, windText } from "@/lib/format";
import { BODY_LEVELS, SWELL_ENTRY_LABEL, WIND_LABEL, compassLabel } from "@/lib/surf";
import type { Assessment, HourPoint, Spot } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { SizeUnit, WindUnit } from "@/store/prefs";
import { RateBadge } from "./RateBadge";
import { WindCompass } from "./WindCompass";

interface ConditionsHeroProps {
  hour: HourPoint;
  assessment: Assessment;
  spot: Spot;
  whenLabel: string;
  windUnit: WindUnit;
  sizeUnit: SizeUnit;
}

export function ConditionsHero({ hour, assessment, spot, whenLabel, windUnit, sizeUnit }: ConditionsHeroProps) {
  const { size, swellEntry } = assessment;
  const levelIndex = BODY_LEVELS.findLastIndex((l) => size.total >= l.from);
  const period = hour.swell1.period ?? hour.wave.period;
  const dir = hour.swell1.direction ?? hour.wave.direction;
  const kind = assessment.windKind;

  return (
    <section aria-label="Condições na hora escolhida" className="space-y-5">
      <div>
        <p className="text-sm text-mist tabular-nums">{whenLabel}</p>
        <p className="mt-1 font-display text-[4.25rem] leading-[0.95] font-semibold tracking-tight tabular-nums text-foam">
          {sizeRangeText(size.min, size.max, sizeUnit)}
          <span className="ml-1.5 text-2xl font-medium text-mist">{SIZE_UNIT_LABEL[sizeUnit]}</span>
        </p>
        <p className="mt-2 text-xl font-medium text-foam">
          {size.name}
          {size.name !== "Flat" && <span className="font-normal text-mist"> · {size.body.toLowerCase()}</span>}
        </p>
        {dir != null && (
          <p className="mt-0.5 text-sm text-mist">
            Ondulação de {compassLabel(dir)}
            {period != null && ` · ${Math.round(period)} s`}
            {swellEntry && ` · ${SWELL_ENTRY_LABEL[swellEntry].toLowerCase()}`}
          </p>
        )}
        <div className="mt-3 flex gap-1" aria-hidden>
          {BODY_LEVELS.map((l, i) => (
            <span key={l.label} className={cn("h-1 flex-1 rounded-full", i <= levelIndex ? "bg-sea" : "bg-reef")} />
          ))}
        </div>
        <RateBadge className="mt-4" score={assessment.score} rate={assessment.rate} label={assessment.rateLabel} />
      </div>

      <div className="flex items-center gap-4 rounded-2xl bg-deep p-4">
        <WindCompass facing={spot.facing} windDir={hour.windDirection} kind={kind} />
        <div className="min-w-0">
          <p className="text-sm text-mist">Vento</p>
          <p className="font-display text-4xl leading-none font-semibold tabular-nums text-foam">
            {windText(hour.windSpeed, windUnit)}
            <span className="ml-1 text-lg font-medium text-mist">{WIND_UNIT_LABEL[windUnit]}</span>
          </p>
          <p className="mt-1 text-base font-medium" style={{ color: WIND_COLOR[kind] }}>
            {WIND_LABEL[kind]}
          </p>
          <p className="mt-1 text-sm text-mist tabular-nums">
            {hour.windDirection != null && `de ${compassLabel(hour.windDirection)} · `}
            rajada {windText(hour.windGusts, windUnit)}
          </p>
        </div>
      </div>
    </section>
  );
}
