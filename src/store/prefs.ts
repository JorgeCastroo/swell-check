import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_FAVORITES, DEFAULT_SPOT_ID } from "@/lib/spots";
import type { SpotCalibration } from "@/lib/types";

export type WindUnit = "kmh" | "kn";
export type SizeUnit = "m" | "ft";

interface PrefsState {
  spotId: string;
  favorites: string[];
  windUnit: WindUnit;
  sizeUnit: SizeUnit;
  calibration: Record<string, SpotCalibration>;
  /** Já passou pela tela de primeiro acesso. */
  onboarded: boolean;
  finishOnboarding: (spotId: string) => void;
  setSpot: (id: string) => void;
  toggleFavorite: (id: string) => void;
  setWindUnit: (u: WindUnit) => void;
  setSizeUnit: (u: SizeUnit) => void;
  setCalibration: (spotId: string, c: SpotCalibration) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      spotId: DEFAULT_SPOT_ID,
      favorites: DEFAULT_FAVORITES,
      windUnit: "kmh",
      sizeUnit: "m",
      calibration: {},
      onboarded: false,
      finishOnboarding: (spotId) => set({ spotId, onboarded: true }),
      setSpot: (spotId) => set({ spotId }),
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
        })),
      setWindUnit: (windUnit) => set({ windUnit }),
      setSizeUnit: (sizeUnit) => set({ sizeUnit }),
      setCalibration: (spotId, c) =>
        set((s) => ({ calibration: { ...s.calibration, [spotId]: { ...s.calibration[spotId], ...c } } })),
    }),
    {
      name: "swellcheck-prefs",
      version: 3,
      migrate: (persisted, version) => {
        const state = { onboarded: false, ...(persisted as object) } as Partial<PrefsState>;
        // v3: sem favoritas padrão. Remove as antigas (Jaguaribe + Ipitanga) se ninguém mexeu nelas.
        if (version < 3 && state.favorites?.join() === "jaguaribe,ipitanga") state.favorites = [];
        return state as PrefsState;
      },
      // window.localStorage: no servidor dá ReferenceError e o persist fica sem storage.
      storage: createJSONStorage(() => window.localStorage),
      partialize: ({ spotId, favorites, windUnit, sizeUnit, calibration, onboarded }) => ({
        onboarded,
        spotId,
        favorites,
        windUnit,
        sizeUnit,
        calibration,
      }),
    },
  ),
);
