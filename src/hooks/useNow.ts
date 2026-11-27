"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  const onVisible = () => document.visibilityState === "visible" && onChange();
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

/** Snapshot estável por minuto. */
const getSnapshot = () => Math.floor(Date.now() / MINUTE) * MINUTE;
/** No servidor não existe "agora": nada de new Date() no render do servidor. */
const getServerSnapshot = () => null;

/** Hora atual (epoch ms, arredondada ao minuto), ou null no servidor. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
