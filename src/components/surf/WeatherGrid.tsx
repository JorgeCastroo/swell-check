import { Cloud, CloudRain, Droplets, Sun, Sunrise, Sunset, Thermometer } from "lucide-react";
import { clockLabel, fmt } from "@/lib/format";
import type { DayInfo, HourPoint } from "@/lib/types";

function Stat({ icon: Icon, label, value }: { icon: typeof Sun; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <Icon className="size-4 shrink-0 text-mist" strokeWidth={2} aria-hidden />
      <span className="flex-1 text-sm text-mist">{label}</span>
      <span className="text-base text-foam tabular-nums">{value}</span>
    </div>
  );
}

export function WeatherGrid({ hour, day }: { hour: HourPoint; day: DayInfo | undefined }) {
  const rain =
    hour.precipProbability == null
      ? "–"
      : `${fmt(hour.precipProbability, 0)}%${hour.precipitation ? ` · ${fmt(hour.precipitation, 1)} mm` : ""}`;
  return (
    <section aria-labelledby="weather-title">
      <h2 id="weather-title" className="text-sm font-medium text-mist">
        Tempo
      </h2>
      <div className="grid grid-cols-1 gap-x-6 divide-y divide-line min-[420px]:grid-cols-2 min-[420px]:divide-y-0">
        <Stat icon={Droplets} label="Água" value={`${fmt(hour.waterTemp, 0)}°`} />
        <Stat icon={Thermometer} label="Ar" value={`${fmt(hour.temperature, 0)}°`} />
        <Stat icon={CloudRain} label="Chuva" value={rain} />
        <Stat icon={Sun} label="UV" value={`${fmt(hour.uv, 0)}${day?.uvMax != null ? ` · máx ${fmt(day.uvMax, 0)}` : ""}`} />
        <Stat icon={Cloud} label="Nuvens" value={`${fmt(hour.cloudCover, 0)}%`} />
        <Stat icon={Sunrise} label="Nascer do sol" value={clockLabel(day?.sunrise ?? null)} />
        <Stat icon={Sunset} label="Pôr do sol" value={clockLabel(day?.sunset ?? null)} />
      </div>
    </section>
  );
}
