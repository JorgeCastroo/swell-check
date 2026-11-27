"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { RATE_COLOR, WIND_COLOR } from "@/lib/colors";
import type { RateKey, WindKind } from "@/lib/types";
import { MAP_BOTTOM_PX, MAP_TOP_PX } from "./layout";

export interface SpotMarker {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Tamanho já formatado ("0,6"), ou null enquanto carrega. */
  size: string | null;
  rate: RateKey | null;
  /** De onde o vento vem (graus). */
  windDir: number | null;
  windKind: WindKind | null;
  /** Ponto tocado no mapa (ainda não salvo). */
  probe?: boolean;
}

interface SpotsMapProps {
  markers: SpotMarker[];
  selectedId: string;
  /** Praias que entram no enquadramento inicial. */
  initialBounds: [number, number][];
  /** Ponto para voar e dar zoom; `key` muda a cada pedido. */
  focus: { lat: number; lon: number; key: number } | null;
  onSelect: (id: string) => void;
  /** Toque no mapa fora dos pins. */
  onTap: (p: { lat: number; lon: number }) => void;
  /** Centro da área visível (acima do painel) e zoom, a cada movimento. */
  onView: (v: { lat: number; lon: number; zoom: number }) => void;
}

/** Zoom ao focar uma praia. */
const FOCUS_ZOOM = 14;
/** Metade da altura do painel de baixo: o ponto fica no meio da área visível. */
const SHEET_OFFSET_PX = (MAP_BOTTOM_PX - MAP_TOP_PX) / 2;

/** Voa até o ponto pedido, descontando o painel de baixo. */
function FlyTo({ focus }: { focus: SpotsMapProps["focus"] }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    const target = map.unproject(map.project([focus.lat, focus.lon], FOCUS_ZOOM).add([0, SHEET_OFFSET_PX]), FOCUS_ZOOM);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) map.setView(target, FOCUS_ZOOM);
    else map.flyTo(target, FOCUS_ZOOM, { duration: 0.8 });
  }, [focus, map]);
  return null;
}

/** Repassa toques e o centro visível para a tela. */
function MapEvents({ onTap, onView }: Pick<SpotsMapProps, "onTap" | "onView">) {
  const map = useMapEvents({
    click: (e) => onTap({ lat: e.latlng.lat, lon: e.latlng.lng }),
    moveend: () => report(),
  });
  function report() {
    const size = map.getSize();
    const c = map.containerPointToLatLng([size.x / 2, (MAP_TOP_PX + size.y - MAP_BOTTOM_PX) / 2]);
    onView({ lat: c.lat, lon: c.lng, zoom: map.getZoom() });
  }
  return null;
}

// Geometria do ícone lucide Navigation2 (seta), para usar dentro do HTML do pin.
const ARROW = '<polygon points="12 2 19 21 12 17 5 21 12 2"/>';

function pinIcon(m: SpotMarker, selected: boolean) {
  const rate = m.rate ? RATE_COLOR[m.rate] : "var(--color-mist)";
  const wind = m.windKind ? WIND_COLOR[m.windKind] : "var(--color-mist)";
  const arrow =
    m.windDir == null || m.windKind === "calm"
      ? ""
      : `<svg class="sc-pin-arrow" viewBox="0 0 24 24" style="transform:rotate(${m.windDir + 180}deg);color:${wind}" aria-hidden="true">${ARROW}</svg>`;
  const html = `<div class="sc-pin${selected ? " is-selected" : ""}${m.probe ? " is-probe" : ""}" style="--pin-rate:${rate}">
    <span class="sc-pin-size">${m.size ?? "…"}</span>${arrow}
  </div>`;
  return L.divIcon({ className: "sc-pin-wrap", html, iconSize: [72, 32], iconAnchor: [36, 16] });
}

/** Mapa escuro com um pin por praia: cor = nota, número = tamanho, seta = vento. */
export default function SpotsMap({ markers, selectedId, initialBounds, focus, onSelect, onTap, onView }: SpotsMapProps) {
  const bounds = useMemo(() => L.latLngBounds(initialBounds), [initialBounds]);

  return (
    <MapContainer
      bounds={bounds}
      // Desconta o header (em cima) e o painel de hora/praia (embaixo).
      boundsOptions={{ paddingTopLeft: [40, MAP_TOP_PX], paddingBottomRight: [40, MAP_BOTTOM_PX], maxZoom: 13 }}
      zoomControl={false}
      attributionControl
      className="size-full"
    >
      {/* Esri Dark Gray: sem chave, com atribuição. A base é tingida de azul no CSS (.sc-map-base). */}
      <TileLayer
        url="https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles &copy; Esri — Esri, HERE, Garmin, &copy; OpenStreetMap"
        className="sc-map-base"
        maxZoom={16}
      />
      <TileLayer
        url="https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
        opacity={0.7}
      />
      <FlyTo focus={focus} />
      <MapEvents onTap={onTap} onView={onView} />
      {markers.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lon]}
          icon={pinIcon(m, m.id === selectedId)}
          zIndexOffset={m.id === selectedId ? 1000 : 0}
          keyboard
          title={m.name}
          eventHandlers={{ click: () => onSelect(m.id) }}
        />
      ))}
    </MapContainer>
  );
}
