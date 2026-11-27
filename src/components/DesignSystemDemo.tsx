"use client";

import { Info } from "lucide-react";
import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TideChart } from "@/components/charts/TideChart";
import { WaveChart } from "@/components/charts/WaveChart";
import { WindChart } from "@/components/charts/WindChart";
import { ConditionsHero } from "@/components/surf/ConditionsHero";
import { DayPicker } from "@/components/surf/DayPicker";
import { WindCompass } from "@/components/surf/WindCompass";
import { dayLabel } from "@/lib/format";
import { buildMock } from "@/lib/mock";
import { getSpot } from "@/lib/spots";
import { assessHour, dateOf, dayRange, dayScore, isSurfHour, rateLabel, tideEvents } from "@/lib/surf";

const START = "2026-11-26";

/** Partes interativas e com dados de teste do /design-system. */
export function DesignSystemDemo() {
  use(browser("Demonstração interativa com dados de teste."));
  const spot = getSpot("jaguaribe");
  const forecast = useMemo(() => buildMock(spot, START), [spot]);
  const assessed = useMemo(() => forecast.hours.map((h) => assessHour(h, spot)), [forecast, spot]);
  const [time, setTime] = useState(`${START}T06:00`);
  const [unit, setUnit] = useState("kmh");
  const [day, setDay] = useState(START);

  const idx = forecast.hours.findIndex((h) => h.time === time);
  const dayIdx = forecast.hours.flatMap((h, i) => (dateOf(h.time) === START ? [i] : []));
  const events = tideEvents(forecast.hours.map((h) => ({ time: h.time, level: h.seaLevel }))).filter((e) => dateOf(e.time) === START);

  const summaries = forecast.days.map((d) => {
    const items = assessed.filter((a) => dateOf(a.time) === d.date);
    const r = dayRange(items);
    const score = dayScore(items);
    return {
      date: d.date,
      label: dayLabel(d.date, START),
      lo: r?.lo ?? null,
      hi: r?.hi ?? null,
      rate: score == null ? null : rateLabel(score),
      rates: items.filter((a) => isSurfHour(a.time)).map((a) => ({ time: a.time, rate: a.rate })),
    };
  });

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-mist">Interação</h2>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup type="single" spacing={1} value={unit} onValueChange={(v) => v && setUnit(v)} className="h-12 rounded-xl bg-deep p-1">
            <ToggleGroupItem value="kmh" className="h-10 rounded-lg px-4 text-mist data-[state=on]:bg-reef data-[state=on]:text-foam">km/h</ToggleGroupItem>
            <ToggleGroupItem value="kn" className="h-10 rounded-lg px-4 text-mist data-[state=on]:bg-reef data-[state=on]:text-foam">nós</ToggleGroupItem>
          </ToggleGroup>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11 rounded-full" aria-label="Exemplo de tooltip">
                <Info className="size-5" strokeWidth={2.25} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Tooltip com tokens</TooltipContent>
          </Tooltip>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="secondary" className="h-11 rounded-xl px-5">Abrir gaveta</Button>
            </DrawerTrigger>
            <DrawerContent className="border-0 bg-deep">
              <DrawerHeader>
                <DrawerTitle className="text-xl font-semibold">Gaveta (vaul)</DrawerTitle>
                <DrawerDescription>Abre de baixo, como app nativo.</DrawerDescription>
              </DrawerHeader>
              <div className="h-32" />
            </DrawerContent>
          </Drawer>
        </div>
        <Tabs defaultValue="a">
          <TabsList className="h-12 w-full rounded-xl bg-deep p-1">
            <TabsTrigger value="a" className="h-10 rounded-lg border-0 text-mist data-[state=active]:bg-reef data-[state=active]:text-foam dark:data-[state=active]:bg-reef">Vento</TabsTrigger>
            <TabsTrigger value="b" className="h-10 rounded-lg border-0 text-mist data-[state=active]:bg-reef data-[state=active]:text-foam dark:data-[state=active]:bg-reef">Mar</TabsTrigger>
            <TabsTrigger value="c" className="h-10 rounded-lg border-0 text-mist data-[state=active]:bg-reef data-[state=active]:text-foam dark:data-[state=active]:bg-reef">Maré</TabsTrigger>
          </TabsList>
          <TabsContent value="a" className="p-2 text-sm text-mist">Conteúdo da aba Vento.</TabsContent>
          <TabsContent value="b" className="p-2 text-sm text-mist">Conteúdo da aba Mar.</TabsContent>
          <TabsContent value="c" className="p-2 text-sm text-mist">Conteúdo da aba Maré.</TabsContent>
        </Tabs>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-mist">Bússola de vento</h2>
        <p className="text-sm text-mist">Jaguaribe (facing 150°): terral vem de NO, maral de SE.</p>
        <div className="flex flex-wrap gap-4">
          <WindCompass facing={spot.facing} windDir={320} kind="offshore" size={96} />
          <WindCompass facing={spot.facing} windDir={60} kind="cross" size={96} />
          <WindCompass facing={spot.facing} windDir={140} kind="onshore" size={96} />
          <WindCompass facing={spot.facing} windDir={null} kind="calm" size={96} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-mist">Dias</h2>
        <DayPicker days={summaries} active={day} onSelect={setDay} sizeUnit="m" />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-mist">Hero</h2>
        <ConditionsHero
          hour={forecast.hours[idx]}
          assessment={assessed[idx]}
          spot={spot}
          whenLabel="Qui 26 · 6h"
          windUnit={unit === "kn" ? "kn" : "kmh"}
          sizeUnit="m"
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-mist">Gráficos (toque para trocar a hora)</h2>
        <div className="space-y-6">
          <WindChart
            unit={unit === "kn" ? "kn" : "kmh"}
            activeTime={time}
            onSelect={setTime}
            rows={dayIdx.map((i) => ({
              time: forecast.hours[i].time,
              speed: forecast.hours[i].windSpeed,
              gust: forecast.hours[i].windGusts,
              dir: forecast.hours[i].windDirection,
              kind: assessed[i].windKind,
            }))}
          />
          <WaveChart
            unit="m"
            activeTime={time}
            onSelect={setTime}
            rows={dayIdx.map((i) => ({
              time: forecast.hours[i].time,
              size: assessed[i].size.total,
              period: forecast.hours[i].swell1.period,
              rate: assessed[i].rate,
            }))}
          />
          <TideChart
            activeTime={time}
            onSelect={setTime}
            events={events}
            rows={dayIdx.map((i) => ({ time: forecast.hours[i].time, level: forecast.hours[i].seaLevel }))}
          />
        </div>
      </section>
    </div>
  );
}
