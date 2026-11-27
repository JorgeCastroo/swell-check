import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Spot, SpotCalibration } from "@/lib/types";

export type WindUnit = "kmh" | "kn";
export type SizeUnit = "m" | "ft";

const DEFAULT_SPOT_ID = "jaguaribe";

interface PrefsState {
  spotId: string;
  favorites: string[];
  windUnit: WindUnit;
  sizeUnit: SizeUnit;
  calibration: Record<string, SpotCalibration>;
  /** Praias que o usuário criou tocando no mapa. */
  customSpots: Spot[];
  /** Já passou pela tela de primeiro acesso. */
  onboarded: boolean;
  finishOnboarding: (spotId: string) => void;
  setSpot: (id: string) => void;
  toggleFavorite: (id: string) => void;
  setWindUnit: (u: WindUnit) => void;
  setSizeUnit: (u: SizeUnit) => void;
  setCalibration: (spotId: string, c: SpotCalibration) => void;
  addCustomSpot: (spot: Spot) => void;
  removeCustomSpot: (id: string) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      spotId: DEFAULT_SPOT_ID,
      favorites: [],
      windUnit: "kmh",
      sizeUnit: "m",
      calibration: {},
      customSpots: [],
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
      addCustomSpot: (spot) =>
        set((s) => ({ customSpots: [...s.customSpots.filter((c) => c.id !== spot.id), spot] })),
      removeCustomSpot: (id) =>
        set((s) => ({
          customSpots: s.customSpots.filter((c) => c.id !== id),
          favorites: s.favorites.filter((f) => f !== id),
          spotId: s.spotId === id ? DEFAULT_SPOT_ID : s.spotId,
        })),
    }),
    {
      name: "swellcheck-prefs",
      version: 4,
      migrate: (persisted, version) => {
        const state = { onboarded: false, customSpots: [], ...(persisted as object) } as Partial<PrefsState>;
        // v3: sem favoritas padrão. Remove as antigas (Jaguaribe + Ipitanga) se ninguém mexeu nelas.
        if (version < 3 && state.favorites?.join() === "jaguaribe,ipitanga") state.favorites = [];
        return state as PrefsState;
      },
      // window.localStorage: no servidor dá ReferenceError e o persist fica sem storage.
      storage: createJSONStorage(() => window.localStorage),
      partialize: ({ spotId, favorites, windUnit, sizeUnit, calibration, customSpots, onboarded }) => ({
        onboarded,
        spotId,
        favorites,
        windUnit,
        sizeUnit,
        calibration,
        customSpots,
      }),
    },
  ),
);
