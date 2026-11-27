import type { Metadata } from "next";
import { Suspense } from "react";
import { MapScreen } from "@/components/map/MapScreen";

export const metadata: Metadata = { title: "Mapa · Swell Check" };

export default function MapPage() {
  return (
    <Suspense fallback={<main className="h-dvh w-full bg-abyss" aria-busy="true" />}>
      <MapScreen />
    </Suspense>
  );
}
