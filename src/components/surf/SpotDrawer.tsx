"use client";

import { LocateFixed, Search, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { LOCATION_MESSAGE, useLocation } from "@/hooks/useLocation";
import { normalizeText } from "@/lib/format";
import { spotsByDistance, useSpots } from "@/lib/spots";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/store/prefs";
import { SpotList } from "./SpotList";

export function SpotDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const spotId = usePrefs((s) => s.spotId);
  const favorites = usePrefs((s) => s.favorites);
  const setSpot = usePrefs((s) => s.setSpot);
  const toggleFavorite = usePrefs((s) => s.toggleFavorite);
  const customSpots = usePrefs((s) => s.customSpots);
  const removeCustomSpot = usePrefs((s) => s.removeCustomSpot);
  const [query, setQuery] = useState("");
  const { status, coords, request } = useLocation();
  const spots = useSpots();

  const q = normalizeText(query.trim());
  const all = coords ? spotsByDistance(coords.lat, coords.lon, spots) : spots.map((spot) => ({ spot }));
  const items = all.filter(({ spot }) => !q || normalizeText(`${spot.name} ${spot.region}`).includes(q));
  const message = LOCATION_MESSAGE[status];

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-0 bg-deep">
        <div className="mx-auto w-full max-w-md px-5 pb-[max(env(safe-area-inset-bottom),1rem)]">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle className="text-xl font-semibold">Praias</DrawerTitle>
            <DrawerDescription className="sr-only">Escolha a praia e marque as favoritas.</DrawerDescription>
          </DrawerHeader>
          <div className="flex gap-2">
            <label className="relative block flex-1">
              <span className="sr-only">Buscar praia</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mist" strokeWidth={2.25} aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar"
                className="h-11 w-full rounded-xl bg-reef pr-3 pl-9 text-base text-foam placeholder:text-mist focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={request}
              disabled={status === "asking"}
              aria-label="Ordenar pela minha localização"
              className={cn("grid size-11 shrink-0 place-items-center rounded-xl bg-reef", coords ? "text-sea" : "text-foam")}
            >
              <LocateFixed className="size-5" strokeWidth={2.25} />
            </button>
          </div>
          {message && (
            <p className="mt-2 text-sm text-mist" role="status">
              {message}
            </p>
          )}
          <div className="mt-1 max-h-[55vh] overflow-y-auto">
            <SpotList
              items={items}
              selectedId={spotId}
              onSelect={(id) => {
                setSpot(id);
                onOpenChange(false);
              }}
              trailing={(spot) => {
                const fav = favorites.includes(spot.id);
                const custom = customSpots.some((c) => c.id === spot.id);
                return (
                  <>
                  {custom && (
                    <button
                      type="button"
                      onClick={() => removeCustomSpot(spot.id)}
                      aria-label={`Apagar ${spot.name}`}
                      className="grid size-11 shrink-0 place-items-center"
                    >
                      <Trash2 className="size-5 text-mist" strokeWidth={2} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleFavorite(spot.id)}
                    aria-pressed={fav}
                    aria-label={fav ? `Remover ${spot.name} das favoritas` : `Favoritar ${spot.name}`}
                    className="grid size-11 shrink-0 place-items-center"
                  >
                    <Star className={cn("size-5", fav ? "fill-sand text-sand" : "text-mist")} strokeWidth={2} />
                  </button>
                  </>
                );
              }}
            />
            {!items.length && <p className="py-6 text-center text-sm text-mist">Nenhuma praia encontrada.</p>}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
