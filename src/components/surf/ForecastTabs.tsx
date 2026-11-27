"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TideChart, type TideRow } from "@/components/charts/TideChart";
import { WaveChart, type WaveRow } from "@/components/charts/WaveChart";
import { WindChart, type WindRow } from "@/components/charts/WindChart";
import { hourLabel } from "@/lib/format";
import type { TideEvent, TideTrend } from "@/lib/types";
import type { SizeUnit, WindUnit } from "@/store/prefs";

interface ForecastTabsProps {
  windRows: WindRow[];
  waveRows: WaveRow[];
  tideRows: TideRow[];
  tideEvents: TideEvent[];
  tideAvailable: boolean;
  tideTrend: TideTrend | null;
  nextTide: TideEvent | null;
  activeTime: string;
  onSelect: (time: string) => void;
  windUnit: WindUnit;
  sizeUnit: SizeUnit;
}

const trigger =
  "h-10 flex-1 rounded-lg border-0 text-sm font-medium text-mist shadow-none data-[state=active]:bg-reef data-[state=active]:text-foam dark:data-[state=active]:bg-reef dark:data-[state=active]:border-0";

export function ForecastTabs(p: ForecastTabsProps) {
  const tideNote = [
    p.tideTrend === "rising" ? "Enchendo" : p.tideTrend === "falling" ? "Secando" : null,
    p.nextTide ? `${p.nextTide.type === "high" ? "cheia" : "seca"} às ${hourLabel(p.nextTide.time)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section aria-label="Gráficos do dia">
      <Tabs defaultValue="wind">
        <TabsList className="h-12 w-full rounded-xl bg-deep p-1">
          <TabsTrigger value="wind" className={trigger}>Vento</TabsTrigger>
          <TabsTrigger value="sea" className={trigger}>Mar</TabsTrigger>
          <TabsTrigger value="tide" className={trigger}>Maré</TabsTrigger>
        </TabsList>
        <TabsContent value="wind" className="mt-3">
          <WindChart rows={p.windRows} unit={p.windUnit} activeTime={p.activeTime} onSelect={p.onSelect} />
        </TabsContent>
        <TabsContent value="sea" className="mt-3">
          <WaveChart rows={p.waveRows} unit={p.sizeUnit} activeTime={p.activeTime} onSelect={p.onSelect} />
        </TabsContent>
        <TabsContent value="tide" className="mt-3">
          {p.tideAvailable ? (
            <>
              {tideNote && <p className="text-sm text-foam first-letter:uppercase">{tideNote}</p>}
              <TideChart rows={p.tideRows} events={p.tideEvents} activeTime={p.activeTime} onSelect={p.onSelect} />
              <p className="text-xs text-mist">Estimativa do modelo. Para precisão, use a tábua da Marinha.</p>
            </>
          ) : (
            <p className="grid h-56 place-items-center text-center text-sm text-mist">Sem dado de maré para esta praia.</p>
          )}
        </TabsContent>
      </Tabs>
      <p className="mt-2 text-xs text-mist">Toque no gráfico para ver outra hora.</p>
    </section>
  );
}
