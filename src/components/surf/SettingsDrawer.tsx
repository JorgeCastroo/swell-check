"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePrefs, type SizeUnit, type WindUnit } from "@/store/prefs";

const itemClass =
  "h-10 flex-1 rounded-lg border-0 px-4 text-base text-mist data-[state=on]:bg-reef data-[state=on]:text-foam data-[state=on]:font-medium";

export function SettingsDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const windUnit = usePrefs((s) => s.windUnit);
  const sizeUnit = usePrefs((s) => s.sizeUnit);
  const setWindUnit = usePrefs((s) => s.setWindUnit);
  const setSizeUnit = usePrefs((s) => s.setSizeUnit);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-0 bg-deep">
        <div className="mx-auto w-full max-w-md space-y-5 px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle className="text-xl font-semibold">Unidades</DrawerTitle>
            <DrawerDescription>Unidades salvas neste aparelho.</DrawerDescription>
          </DrawerHeader>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm text-mist">Vento</legend>
            <ToggleGroup
              type="single"
              spacing={1}
              value={windUnit}
              onValueChange={(v) => v && setWindUnit(v as WindUnit)}
              className="h-12 w-full rounded-xl bg-abyss p-1"
            >
              <ToggleGroupItem value="kmh" className={itemClass}>km/h</ToggleGroupItem>
              <ToggleGroupItem value="kn" className={itemClass}>nós</ToggleGroupItem>
            </ToggleGroup>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm text-mist">Tamanho do mar</legend>
            <ToggleGroup
              type="single"
              spacing={1}
              value={sizeUnit}
              onValueChange={(v) => v && setSizeUnit(v as SizeUnit)}
              className="h-12 w-full rounded-xl bg-abyss p-1"
            >
              <ToggleGroupItem value="m" className={itemClass}>metros</ToggleGroupItem>
              <ToggleGroupItem value="ft" className={itemClass}>pés</ToggleGroupItem>
            </ToggleGroup>
          </fieldset>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
