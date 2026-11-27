"use client";

import { LocateFixed } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { LOCATION_MESSAGE, useLocation } from "@/hooks/useLocation";
import { SPOTS, spotsByDistance } from "@/lib/spots";
import { usePrefs } from "@/store/prefs";
import { SpotList } from "./SpotList";

/** Primeiro acesso: localização ou escolha manual da praia. */
export function Onboarding() {
  const finish = usePrefs((s) => s.finishOnboarding);
  const { status, coords, request } = useLocation();

  const items = coords ? spotsByDistance(coords.lat, coords.lon) : SPOTS.map((spot) => ({ spot }));
  const nearest = coords ? items[0] : null;
  const message = LOCATION_MESSAGE[status];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),3rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <Image src="/logo.webp" alt="Swell Check" width={56} height={56} className="size-14 rounded-2xl" priority />
      <h1 className="mt-8 text-[1.75rem] leading-tight font-semibold text-foam">Qual é a sua praia?</h1>
      <p className="mt-2 text-base text-mist">
        A gente usa sua localização só para achar a praia mais perto. Nada sai do seu celular.
      </p>

      <div className="mt-8 space-y-3">
        {nearest ? (
          <Button className="h-14 w-full rounded-2xl text-base" onClick={() => finish(nearest.spot.id)}>
            Continuar com {nearest.spot.name}
          </Button>
        ) : (
          <Button className="h-14 w-full rounded-2xl text-base" onClick={request} disabled={status === "asking"}>
            <LocateFixed className="size-5" strokeWidth={2.25} aria-hidden />
            Usar minha localização
          </Button>
        )}
        {message && (
          <p className="text-center text-sm text-mist" role="status">
            {message}
          </p>
        )}
      </div>

      <h2 className="mt-10 text-sm font-medium text-mist">{nearest ? "Ou escolha outra" : "Ou escolha na lista"}</h2>
      <SpotList items={items} onSelect={finish} />
    </main>
  );
}
