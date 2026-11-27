import { SIZE_UNIT_LABEL, fmt, sizeText } from "@/lib/format";
import { compassLabel, componentAtBeach, swellExposure } from "@/lib/surf";
import type { HourPoint, Spot, SwellComponent, SwellEntry } from "@/lib/types";
import type { SizeUnit } from "@/store/prefs";
import { DirIcon } from "./DirIcon";

const SHORT_ENTRY: Record<SwellEntry, string> = { front: "de frente", side: "de lado", little: "entra pouco", blocked: "bloqueada" };

interface SwellListProps {
  hour: HourPoint;
  spot: Spot;
  sizeUnit: SizeUnit;
}

function Row({ title, sub, value, dir }: { title: string; sub: string; value: string; dir: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-base text-foam">{title}</p>
        <p className="text-sm text-mist">{sub}</p>
      </div>
      <div className="text-right">
        <p className="text-base text-foam tabular-nums">{value}</p>
        <p className="flex items-center justify-end gap-1 text-sm text-mist">{dir}</p>
      </div>
    </li>
  );
}

export function SwellList({ hour, spot, sizeUnit }: SwellListProps) {
  const unit = SIZE_UNIT_LABEL[sizeUnit];
  const rows: { name: string; c: SwellComponent }[] = [
    { name: "Swell 1", c: hour.swell1 },
    { name: "Swell 2", c: hour.swell2 },
    { name: "Mar de vento", c: hour.windWave },
  ];

  return (
    <section aria-labelledby="swells-title">
      <h2 id="swells-title" className="text-sm font-medium text-mist">
        Ondulações
      </h2>
      <ul className="divide-y divide-line">
        {rows.map(({ name, c }) => {
          if (c.height == null) return <Row key={name} title={name} sub="sem dado" value="–" dir={null} />;
          const entry = c.direction == null ? null : swellExposure(c.direction, spot.facing);
          const sub = entry
            ? entry === "blocked"
              ? "bloqueada"
              : `${SHORT_ENTRY[entry]} · ~${sizeText(componentAtBeach(c, spot), sizeUnit)} ${unit} na praia`
            : "";
          return (
            <Row
              key={name}
              title={name}
              sub={sub}
              value={`${sizeText(c.height, sizeUnit)} ${unit}${c.period != null ? ` · ${Math.round(c.period)} s` : ""}`}
              dir={
                c.direction != null && (
                  <>
                    <DirIcon deg={c.direction} className="size-3.5" /> {compassLabel(c.direction)}
                  </>
                )
              }
            />
          );
        })}
        <Row
          title="Correnteza"
          sub={hour.currentDirection != null ? `para ${compassLabel(hour.currentDirection)}` : "sem dado"}
          value={hour.currentVelocity != null ? `${fmt(hour.currentVelocity, 1)} km/h` : "–"}
          dir={hour.currentDirection != null && <DirIcon deg={hour.currentDirection} mode="to" className="size-3.5" />}
        />
      </ul>
    </section>
  );
}
