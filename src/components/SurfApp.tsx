"use client";

import { formatInTimeZone } from "date-fns-tz";
import { ChevronDown, Map as MapIcon, RefreshCw, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { Button } from "@/components/ui/button";
import { AppFooter } from "@/components/surf/AppFooter";
import { BestTime } from "@/components/surf/BestTime";
import { ConditionsHero } from "@/components/surf/ConditionsHero";
import { DayPicker, type DaySummary } from "@/components/surf/DayPicker";
import { HourSlider } from "@/components/surf/HourSlider";
import { NextSwells } from "@/components/surf/NextSwells";
import { ForecastTabs } from "@/components/surf/ForecastTabs";
import { Onboarding } from "@/components/surf/Onboarding";
import { SettingsDrawer } from "@/components/surf/SettingsDrawer";
import { ContentSkeleton } from "@/components/surf/Skeletons";
import { SpotDrawer } from "@/components/surf/SpotDrawer";
import { SwellList } from "@/components/surf/SwellList";
import { WeatherGrid } from "@/components/surf/WeatherGrid";
import { useForecast } from "@/hooks/useForecast";
import { useNow } from "@/hooks/useNow";
import { dayLabel, hourLabel, sizeValue, windValue } from "@/lib/format";
import { getSpot, withCalibration } from "@/lib/spots";
import { assessHour, bestHour, dateOf, dayRange, dayScore, findSwells, isSurfHour, rateLabel, tideEvents, tideTrend } from "@/lib/surf";
import type { Forecast, Spot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePrefs, type SizeUnit, type WindUnit } from "@/store/prefs";

interface Selection {
  day: string;
  time: string | null;
}

export function SurfApp() {
  // Preferências (localStorage) e hora local só existem no navegador.
  use(browser("Preferências e hora local vêm do navegador."));
  const onboarded = usePrefs((s) => s.onboarded);
  if (!onboarded) return <Onboarding />;
  return <MainScreen />;
}

function MainScreen() {
  const mock = useSearchParams().get("mock") === "1";
  const spotId = usePrefs((s) => s.spotId);
  const favorites = usePrefs((s) => s.favorites);
  const setSpot = usePrefs((s) => s.setSpot);
  const calibration = usePrefs((s) => s.calibration[s.spotId]);
  const windUnit = usePrefs((s) => s.windUnit);
  const sizeUnit = usePrefs((s) => s.sizeUnit);

  const spot = useMemo(() => withCalibration(getSpot(spotId), calibration), [spotId, calibration]);
  const now = useNow() ?? 0;
  const nowKey = formatInTimeZone(now, spot.tz, "yyyy-MM-dd'T'HH:00");

  const query = useForecast(spot.id, mock);
  const [spotsOpen, setSpotsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Favoritas sem a praia atual (ela já está no título).
  const otherFavorites = favorites.filter((id) => id !== spotId);

  return (
    <main className="mx-auto max-w-md px-5 pb-[max(env(safe-area-inset-bottom),2.5rem)]">
      <header className="sticky top-0 z-20 -mx-5 bg-background/90 px-5 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSpotsOpen(true)}
            className="flex min-h-11 min-w-0 items-center gap-1.5 text-left"
            aria-label={`Praia: ${spot.name}. Trocar praia`}
          >
            <span className="min-w-0">
              <span className="block truncate text-xl leading-tight font-semibold text-foam">{spot.name}</span>
              <span className="block truncate text-xs text-mist">{spot.region}</span>
            </span>
            <ChevronDown className="size-5 shrink-0 text-mist" strokeWidth={2.25} aria-hidden />
          </button>
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              className="size-11 rounded-full text-mist"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
              aria-label="Atualizar previsão"
            >
              <RefreshCw className={cn("size-5", query.isFetching && "animate-spin")} strokeWidth={2} />
            </Button>
            <Button asChild variant="ghost" size="icon" className="size-11 rounded-full text-mist">
              <Link href={mock ? "/mapa?mock=1" : "/mapa"} aria-label="Mapa das praias">
                <MapIcon className="size-5" strokeWidth={2} />
              </Link>
            </Button>
            <Button variant="ghost" size="icon" className="size-11 rounded-full" onClick={() => setSettingsOpen(true)} aria-label="Unidades">
              <SlidersHorizontal className="size-5" strokeWidth={2} />
            </Button>
          </div>
        </div>
      </header>

      <div className="space-y-6 pt-1">
        {otherFavorites.length > 0 && (
          <nav aria-label="Favoritas" className="-mx-5 -mt-1 overflow-x-auto px-5 [scrollbar-width:none]">
            <ul className="flex gap-2">
              {otherFavorites.map((id) => (
                <li key={id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setSpot(id)}
                    className="h-9 rounded-full bg-deep px-3.5 text-sm text-mist active:bg-reef"
                  >
                    {getSpot(id).name}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {query.data ? (
          <>
            {query.isError && (
              <p className="rounded-xl bg-deep px-4 py-3 text-sm text-mist">
                Sem conexão. Mostrando a última previsão.
              </p>
            )}
            <ForecastView key={spot.id} forecast={query.data} spot={spot} nowKey={nowKey} windUnit={windUnit} sizeUnit={sizeUnit} />
            <AppFooter year={formatInTimeZone(now, spot.tz, "yyyy")} />
          </>
        ) : query.isError ? (
          <div className="space-y-4 py-16 text-center">
            <p className="text-lg font-medium text-foam">Não deu para carregar a previsão</p>
            <p className="text-sm text-mist">Confira a internet e tente de novo.</p>
            <Button className="h-12 rounded-xl px-6" onClick={() => query.refetch()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <ContentSkeleton />
        )}
      </div>

      <SpotDrawer open={spotsOpen} onOpenChange={setSpotsOpen} />
      <SettingsDrawer open={settingsOpen} onOpenChange={setSettingsOpen} />
    </main>
  );
}

interface ForecastViewProps {
  forecast: Forecast;
  spot: Spot;
  nowKey: string;
  windUnit: WindUnit;
  sizeUnit: SizeUnit;
}

function ForecastView({ forecast, spot, nowKey, windUnit, sizeUnit }: ForecastViewProps) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const { hours, days } = forecast;
  const today = nowKey.slice(0, 10);

  const assessed = useMemo(() => hours.map((h) => assessHour(h, spot)), [hours, spot]);
  const allTideEvents = useMemo(() => tideEvents(hours.map((h) => ({ time: h.time, level: h.seaLevel }))), [hours]);
  const swells = useMemo(() => findSwells(hours, spot, assessed), [hours, spot, assessed]);

  const dates = days.length ? days.map((d) => d.date) : [...new Set(hours.map((h) => dateOf(h.time)))];
  const activeDay =
    selection && dates.includes(selection.day) ? selection.day : dates.includes(today) ? today : dates[0];

  const dayAssessed = assessed.filter((a) => dateOf(a.time) === activeDay);
  const fromKey = activeDay === today ? nowKey : `${activeDay}T00:00`;
  const best = bestHour(dayAssessed, fromKey);
  // Depois das 18h, sugere a melhor hora de amanhã.
  const tomorrow = activeDay === today ? dates[dates.indexOf(today) + 1] : undefined;
  const tomorrowBest =
    !best && tomorrow ? bestHour(assessed.filter((a) => dateOf(a.time) === tomorrow), `${tomorrow}T00:00`) : null;

  const defaultTime =
    activeDay === today && hours.some((h) => h.time === nowKey) ? nowKey : best?.time ?? `${activeDay}T06:00`;
  const wanted = selection?.day === activeDay && selection.time ? selection.time : defaultTime;
  const hourIndex = Math.max(
    0,
    hours.findIndex((h) => h.time === wanted),
  );
  const hour = hours[hourIndex];
  const assessment = assessed[hourIndex];
  const activeTime = hour.time;

  const summaries: DaySummary[] = dates.map((date) => {
    const items = assessed.filter((a) => dateOf(a.time) === date);
    const range = dayRange(items);
    const score = dayScore(items);
    return {
      date,
      label: dayLabel(date, today),
      lo: range?.lo ?? null,
      hi: range?.hi ?? null,
      rate: score == null ? null : rateLabel(score),
      rates: items.filter((a) => isSurfHour(a.time)).map((a) => ({ time: a.time, rate: a.rate })),
    };
  });

  const dayIdx = hours.flatMap((h, i) => (dateOf(h.time) === activeDay ? [i] : []));
  const windRows = dayIdx.map((i) => ({
    time: hours[i].time,
    speed: windValue(hours[i].windSpeed, windUnit),
    gust: windValue(hours[i].windGusts, windUnit),
    dir: hours[i].windDirection,
    kind: assessed[i].windKind,
  }));
  const waveRows = dayIdx.map((i) => ({
    time: hours[i].time,
    size: sizeValue(assessed[i].size.total, sizeUnit) ?? 0,
    period: hours[i].swell1.period ?? hours[i].wave.period,
    rate: assessed[i].rate,
  }));
  const tideRows = dayIdx.map((i) => ({ time: hours[i].time, level: hours[i].seaLevel }));
  const dayTideEvents = allTideEvents.filter((e) => dateOf(e.time) === activeDay);
  const nextTide = allTideEvents.find((e) => e.time > activeTime) ?? null;

  const selectTime = (time: string) => setSelection({ day: dateOf(time), time });
  const selectDay = (day: string) => setSelection({ day, time: null });
  const openSwellDay = (day: string) => {
    selectDay(day);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const label = dayLabel(activeDay, today);
  const whenLabel = activeTime === nowKey ? `Agora · ${hourLabel(activeTime)}` : `${label} · ${hourLabel(activeTime)}`;
  const dayInfo = days.find((d) => d.date === activeDay);

  return (
    <>
      <DayPicker days={summaries} active={activeDay} onSelect={selectDay} sizeUnit={sizeUnit} />
      <HourSlider
        hours={dayIdx.map((i) => ({ time: hours[i].time, rate: assessed[i].rate, rateLabel: assessed[i].rateLabel }))}
        activeTime={activeTime}
        onSelect={selectTime}
      />
      <ConditionsHero hour={hour} assessment={assessment} spot={spot} whenLabel={whenLabel} windUnit={windUnit} sizeUnit={sizeUnit} />
      <BestTime
        best={best ?? tomorrowBest}
        title={best ? (activeDay === today ? "Melhor hora hoje" : "Melhor hora") : "Melhor hora amanhã"}
        sizeUnit={sizeUnit}
        onSelect={selectTime}
      />
      <NextSwells events={swells} nowKey={nowKey} daysAhead={dates.length} sizeUnit={sizeUnit} onOpenDay={openSwellDay} />
      <ForecastTabs
        windRows={windRows}
        waveRows={waveRows}
        tideRows={tideRows}
        tideEvents={dayTideEvents}
        tideAvailable={forecast.tideAvailable}
        tideTrend={tideTrend(tideRows, tideRows.findIndex((r) => r.time === activeTime))}
        nextTide={nextTide}
        activeTime={activeTime}
        onSelect={selectTime}
        windUnit={windUnit}
        sizeUnit={sizeUnit}
      />
      <SwellList hour={hour} spot={spot} sizeUnit={sizeUnit} />
      <WeatherGrid hour={hour} day={dayInfo} />
    </>
  );
}
