"use client";

import { useCallback, useState } from "react";

export type LocationStatus = "idle" | "asking" | "ok" | "denied" | "unavailable";

/** Pede a localização ao navegador só quando o usuário toca no botão. */
export function useLocation() {
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);

  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      return;
    }
    setStatus("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setStatus("ok");
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }, []);

  return { status, coords, request };
}

export const LOCATION_MESSAGE: Partial<Record<LocationStatus, string>> = {
  asking: "Procurando você…",
  denied: "Sem permissão de localização. Escolha a praia na lista.",
  unavailable: "Não deu para achar sua localização. Escolha a praia na lista.",
};
