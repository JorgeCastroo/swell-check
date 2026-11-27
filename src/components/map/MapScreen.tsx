"use client";

import { formatInTimeZone } from "date-fns-tz";
import { ChevronLeft, Crosshair, MapPin, Search, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { RateBadge } from "@/components/surf/RateBadge";
import { useAllForecasts } from "@/hooks/useForecast";
import { useNow } from "@/hooks/useNow";
import { usePointProbe } from "@/hooks/usePointProbe";
import type { LatLon } from "@/lib/coast";
import { WIND_COLOR } from "@/lib/colors";
import {
  SIZE_UNIT_LABEL,
  WIND_UNIT_LABEL,
  dayLabel,
  hourLabel,
  normalizeText,
  sizeRangeText,
  sizeText,
  windText,
} from "@/lib/format";
import { type Place, searchPlaces } from "@/lib/geocode";
import { PointError } from "@/lib/point";
import { allSpots, distanceKm, getSpot, useSpots, withCalibration } from "@/lib/spots";
import { WIND_LABEL, assessHour, compassLabel, dateOf } from "@/lib/surf";
import type { Assessment, Forecast, HourPoint, Spot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/store/prefs";
import { MAP_BOTTOM_PX, MAP_TOP_PX } from "./layout";
import type { SpotMarker } from "./SpotsMap";

// Leaflet mexe em `window` ao carregar: só no navegador.
const SpotsMap = dynamic(() => import("./SpotsMap"), {
  ssr: false,
  loading: () => <div className="size-full bg-abyss" />,
});

/** Praias até essa distância da praia atual entram no enquadramento inicial. */
const NEARBY_KM = 150;
/** Opções de orientação ao ajustar um ponto (8 direções). */
const FACINGS = [0, 45, 90, 135, 180, 225, 270, 315];
/** A partir desse zoom aparece "Ver previsão aqui". */
const PROBE_ZOOM = 12;

function assessAt(spot: Spot, forecast: Forecast | undefined, time: string) {
  const hour: HourPoint | undefined = forecast?.hours.find((h) => h.time === time);
  const assessment: Assessment | null = hour ? assessHour(hour, spot) : null;
  return { spot, hour, assessment };
}

export function MapScreen() {
  use(browser("O mapa e as preferências só existem no navegador."));
  const mock = useSearchParams().get("mock") === "1";
  const router = useRouter();
  const spotId = usePrefs((s) => s.spotId);
  const setSpot = usePrefs((s) => s.setSpot);
  const addCustomSpot = usePrefs((s) => s.addCustomSpot);
  const calibration = usePrefs((s) => s.calibration);
  const windUnit = usePrefs((s) => s.windUnit);
  const sizeUnit = usePrefs((s) => s.sizeUnit);

  const spots = useSpots();
  const results = useAllForecasts(spots, mock);
  const [selectedId, setSelectedId] = useState(spotId);
  const [time, setTime] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [placesStatus, setPlacesStatus] = useState<"idle" | "loading" | "error">("idle");
  const [focus, setFocus] = useState<{ lat: number; lon: number; key: number } | null>(null);
  const [view, setView] = useState<{ lat: number; lon: number; zoom: number } | null>(null);
  const [point, setPoint] = useState<LatLon | null>(null);
  const probe = usePointProbe(point, mock);
  // Em pontas de terra a orientação automática pode errar: o usuário ajusta.
  const [facingFix, setFacingFix] = useState<number | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const probeSpot = probe.spot ? { ...probe.spot, facing: facingFix ?? probe.spot.facing } : null;

  const home = getSpot(spotId);
  const now = useNow() ?? 0;
  const nowKey = formatInTimeZone(now, home.tz, "yyyy-MM-dd'T'HH:00");
  const today = nowKey.slice(0, 10);
  const activeTime = time ?? nowKey;
  const activeDay = dateOf(activeTime);
  const activeHour = Number(activeTime.slice(11, 13));

  const dates = results.find((r) => r.data)?.data?.days.map((d) => d.date) ?? [];
  const loading = results.filter((r) => r.isPending).length;

  const initialBounds = useMemo(() => {
    const h = getSpot(spotId);
    return allSpots()
      .filter((s) => distanceKm(h.lat, h.lon, s.lat, s.lon) <= NEARBY_KM)
      .map((s) => [s.lat, s.lon] as [number, number]);
  }, [spotId]);

  const q = normalizeText(search.trim());
  const matches = q ? spots.filter((s) => normalizeText(`${s.name} ${s.region}`).includes(q)) : [];

  const fly = (p: LatLon) => setFocus({ ...p, key: Date.now() });

  /** Seleciona uma praia da lista e voa até ela. */
  const goTo = (id: string) => {
    const s = getSpot(id);
    setPoint(null);
    setSelectedId(id);
    fly(s);
    setSearch("");
    setPlaces(null);
  };

  /** Previsão de um ponto qualquer (toque, busca de lugar ou centro da tela). */
  const probeAt = (p: LatLon, flyThere: boolean) => {
    setPoint(p);
    setFacingFix(null);
    setAdjusting(false);
    if (flyThere) fly(p);
    setSearch("");
    setPlaces(null);
  };

  const runPlaceSearch = async () => {
    if (!search.trim()) return;
    setPlacesStatus("loading");
    try {
      // Mais perto de onde você está olhando primeiro ("Barra" existe no Brasil todo).
      const ref = view ?? getSpot(spotId);
      const found = await searchPlaces(search.trim());
      setPlaces(found.sort((a, b) => distanceKm(ref.lat, ref.lon, a.lat, a.lon) - distanceKm(ref.lat, ref.lon, b.lat, b.lon)));
      setPlacesStatus("idle");
    } catch {
      setPlacesStatus("error");
    }
  };

  const rows = spots.map((s, i) => assessAt(withCalibration(s, calibration[s.id]), results[i].data, activeTime));
  const probeRow = probeSpot ? assessAt(probeSpot, probe.forecast.data, activeTime) : null;
  const probeIsSaved = !!probe.spot && spots.some((s) => s.id === probe.spot!.id);

  const toMarker = ({ spot, hour, assessment }: ReturnType<typeof assessAt>, isProbe = false): SpotMarker => ({
    id: spot.id,
    name: spot.name,
    lat: spot.lat,
    lon: spot.lon,
    size: assessment ? sizeText(assessment.size.total, sizeUnit) : null,
    rate: assessment?.rate ?? null,
    windDir: hour?.windDirection ?? null,
    windKind: assessment?.windKind ?? null,
    probe: isProbe,
  });
  const markers = [...rows.map((r) => toMarker(r)), ...(probeRow && !probeIsSaved ? [toMarker(probeRow, true)] : [])];

  const card = point ? probeRow : (rows.find((r) => r.spot.id === selectedId) ?? rows[0]);
  const query = mock ? "?mock=1" : "";

  const pickDay = (date: string) => setTime(`${date}T${String(activeHour).padStart(2, "0")}:00`);
  const pickHour = (h: number) => setTime(`${activeDay}T${String(h).padStart(2, "0")}:00`);

  const saveProbe = () => {
    if (!probeSpot) return null;
    addCustomSpot(probeSpot);
    return probeSpot.id;
  };
  const openForecast = () => {
    const id = point ? saveProbe() : card?.spot.id;
    if (!id) return;
    setSpot(id);
    router.push(`/${query}`);
  };

  const showProbeHere = !point && !q && view && view.zoom >= PROBE_ZOOM;
  const probeMessage = probe.place.isFetching
    ? "Achando a orla…"
    : probe.place.error
      ? probe.place.error instanceof PointError
        ? probe.place.error.message
        : "Não deu para ver esse ponto agora."
      : probe.forecast.isPending
        ? "Buscando previsão…"
        : probe.forecast.isError
          ? "Sem previsão para esse ponto."
          : null;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-abyss">
      <div className="absolute inset-0">
        <SpotsMap
          markers={markers}
          selectedId={point ? (probe.spot?.id ?? "") : selectedId}
          initialBounds={initialBounds}
          focus={focus}
          onSelect={(id) => (id === probe.spot?.id ? undefined : goTo(id))}
          onTap={(p) => probeAt(p, (view?.zoom ?? 0) < PROBE_ZOOM)}
          onView={setView}
        />
      </div>

      {showProbeHere && (
        <Crosshair
          aria-hidden
          strokeWidth={1.5}
          className="pointer-events-none absolute left-1/2 z-[999] size-7 -translate-x-1/2 -translate-y-1/2 text-foam/70"
          style={{ top: `calc((${MAP_TOP_PX}px + 100% - ${MAP_BOTTOM_PX}px) / 2)` }}
        />
      )}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-[1000] mx-auto max-w-md px-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="icon" className="pointer-events-auto size-11 shrink-0 rounded-full bg-deep/90 backdrop-blur">
            <Link href={`/${query}`} aria-label="Voltar">
              <ChevronLeft className="size-5" strokeWidth={2.25} />
            </Link>
          </Button>
          <label className="pointer-events-auto relative flex-1">
            <span className="sr-only">Buscar praia ou lugar</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mist" strokeWidth={2.25} aria-hidden />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPlaces(null);
                setPlacesStatus("idle");
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                if (matches[0]) goTo(matches[0].id);
                else void runPlaceSearch();
              }}
              enterKeyHint="search"
              placeholder={loading ? `Carregando ${loading} praias…` : "Buscar praia ou lugar"}
              className="h-11 w-full rounded-full bg-deep/90 pr-10 pl-10 text-base text-foam backdrop-blur placeholder:text-mist focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPlaces(null);
                }}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-mist"
              >
                <X className="size-4" strokeWidth={2.25} />
              </button>
            )}
          </label>
        </div>

        {q && (
          <ul className="pointer-events-auto mt-2 max-h-[45vh] overflow-y-auto rounded-2xl bg-deep/95 backdrop-blur">
            {matches.map((s) => (
              <li key={s.id}>
                <ResultButton title={s.name} subtitle={s.region} onClick={() => goTo(s.id)} />
              </li>
            ))}
            {places?.map((p) => (
              <li key={`${p.lat},${p.lon}`}>
                <ResultButton title={p.name} subtitle={p.detail} onClick={() => probeAt(p, true)} />
              </li>
            ))}
            {!places && (
              <li>
                <button
                  type="button"
                  onClick={() => void runPlaceSearch()}
                  disabled={placesStatus === "loading"}
                  className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-sm text-foam active:bg-reef"
                >
                  <Search className="size-4 shrink-0 text-mist" strokeWidth={2.25} aria-hidden />
                  {placesStatus === "loading" ? "Buscando…" : `Buscar “${search.trim()}” no mapa`}
                </button>
              </li>
            )}
            {places?.length === 0 && <li className="px-4 py-3 text-sm text-mist">Nenhum lugar com esse nome.</li>}
            {placesStatus === "error" && <li className="px-4 py-3 text-sm text-mist">A busca falhou. Tente de novo.</li>}
          </ul>
        )}

        {showProbeHere && (
          <div className="mt-2 flex justify-center">
            <Button
              variant="secondary"
              className="pointer-events-auto h-10 rounded-full bg-deep/90 px-4 backdrop-blur"
              onClick={() => view && probeAt(view, false)}
            >
              <Crosshair className="size-4" strokeWidth={2.25} aria-hidden />
              Ver previsão aqui
            </Button>
          </div>
        )}
      </header>

      <section
        aria-label="Hora e praia"
        className="absolute inset-x-0 bottom-0 z-[1000] mx-auto max-w-md space-y-4 rounded-t-3xl bg-deep/95 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] backdrop-blur"
      >
        <nav aria-label="Dias" className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none]">
          <ul className="flex gap-1">
            {dates.map((d) => (
              <li key={d} className="shrink-0">
                <button
                  type="button"
                  onClick={() => pickDay(d)}
                  aria-pressed={d === activeDay}
                  className={cn(
                    "h-9 rounded-full px-3.5 text-sm",
                    d === activeDay ? "bg-foam font-medium text-abyss" : "text-mist active:bg-reef",
                  )}
                >
                  {dayLabel(d, today)}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-1">
          <p className="text-sm text-mist tabular-nums">
            {activeTime === nowKey ? "Agora" : dayLabel(activeDay, today)} · {hourLabel(activeTime)}
          </p>
          <Slider
            value={[activeHour]}
            min={0}
            max={23}
            step={1}
            onValueChange={([h]) => pickHour(h)}
            aria-label="Hora"
            className="h-11 [&_[data-slot=slider-range]]:bg-foam [&_[data-slot=slider-thumb]]:size-6 [&_[data-slot=slider-track]]:bg-reef"
          />
        </div>

        <div className="flex items-center gap-3 border-t border-line pt-4">
          <div className="min-w-0 flex-1">
            {point && !probe.spot ? (
              <p className="text-sm text-mist" role="status">
                {probeMessage}
              </p>
            ) : card ? (
              <>
                <p className="truncate text-lg font-semibold text-foam">{card.spot.name}</p>
                {point && (
                  <p className="text-xs text-mist">
                    Praia olha para {compassLabel(card.spot.facing)} ({card.spot.facing}°)
                    {probe.estimated && facingFix == null && " · estimado"}{" "}
                    <button type="button" onClick={() => setAdjusting((a) => !a)} className="text-foam underline underline-offset-2">
                      {adjusting ? "pronto" : "ajustar"}
                    </button>
                  </p>
                )}
                {point && adjusting && (
                  <div className="mt-2 grid grid-cols-4 gap-1" role="group" aria-label="Para onde a praia olha">
                    {FACINGS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFacingFix(f)}
                        aria-pressed={card.spot.facing === f}
                        className={cn(
                          "h-9 rounded-lg text-sm",
                          card.spot.facing === f ? "bg-foam font-medium text-abyss" : "bg-reef text-foam",
                        )}
                      >
                        {compassLabel(f)}
                      </button>
                    ))}
                  </div>
                )}
                {card.assessment && card.hour ? (
                  <>
                    <p className="text-sm text-foam tabular-nums">
                      {sizeRangeText(card.assessment.size.min, card.assessment.size.max, sizeUnit)}{" "}
                      {SIZE_UNIT_LABEL[sizeUnit]} · {card.assessment.size.name}
                    </p>
                    <p className="text-sm text-mist tabular-nums">
                      {windText(card.hour.windSpeed, windUnit)} {WIND_UNIT_LABEL[windUnit]}{" "}
                      <span style={{ color: WIND_COLOR[card.assessment.windKind] }}>
                        {WIND_LABEL[card.assessment.windKind].toLowerCase()}
                      </span>
                      {card.hour.windDirection != null && ` · de ${compassLabel(card.hour.windDirection)}`}
                    </p>
                    <RateBadge className="mt-1" score={card.assessment.score} rate={card.assessment.rate} label={card.assessment.rateLabel} />
                  </>
                ) : (
                  <p className="text-sm text-mist">{point ? (probeMessage ?? "Sem dado nesta hora.") : loading ? "Carregando…" : "Sem dado nesta hora."}</p>
                )}
              </>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            {point && probe.spot && !probeIsSaved && (
              <Button
                variant="secondary"
                className="h-11 rounded-xl px-4"
                onClick={() => {
                  const id = saveProbe();
                  if (id) setSelectedId(id);
                  setPoint(null);
                }}
              >
                Salvar praia
              </Button>
            )}
            {point && !probe.spot && !probe.place.isFetching ? (
              <Button variant="secondary" className="h-11 rounded-xl px-4" onClick={() => setPoint(null)}>
                Fechar
              </Button>
            ) : (
              <Button className="h-11 rounded-xl px-4" onClick={openForecast} disabled={!!point && !probe.spot}>
                Ver previsão
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-mist">Toque na orla para ver qualquer ponto · cor = nota · seta = vento</p>
      </section>
    </main>
  );
}

function ResultButton({ title, subtitle, onClick }: { title: string; subtitle: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left active:bg-reef">
      <MapPin className="size-4 shrink-0 text-mist" strokeWidth={2.25} aria-hidden />
      <span className="min-w-0">
        <span className="block truncate text-base text-foam">{title}</span>
        {subtitle && <span className="block truncate text-xs text-mist">{subtitle}</span>}
      </span>
    </button>
  );
}

