import { ChevronRight } from "lucide-react";
import { RATE_COLOR } from "@/lib/colors";
import { SIZE_UNIT_LABEL, sizeText } from "@/lib/format";
import { WIND_LABEL } from "@/lib/surf";
import type { Assessment } from "@/lib/types";
import type { SizeUnit } from "@/store/prefs";

interface BestTimeProps {
  best: Assessment | null;
  title: string;
  sizeUnit: SizeUnit;
  onSelect: (time: string) => void;
}

export function BestTime({ best, title, sizeUnit, onSelect }: BestTimeProps) {
  if (!best) {
    return <p className="rounded-2xl bg-deep px-4 py-4 text-sm text-mist">Sem janela de surf restante neste dia.</p>;
  }
  return (
    <button
      type="button"
      onClick={() => onSelect(best.time)}
      className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-deep px-4 text-left active:bg-reef"
    >
      <span className="flex-1 text-sm text-mist">{title}</span>
      <span className="flex items-center gap-2 text-sm text-foam tabular-nums">
        <span className="size-2 rounded-full" style={{ backgroundColor: RATE_COLOR[best.rate] }} aria-label={best.rateLabel} />
        {Number(best.time.slice(11, 13))}h · {sizeText(best.size.total, sizeUnit)} {SIZE_UNIT_LABEL[sizeUnit]} ·{" "}
        {WIND_LABEL[best.windKind].toLowerCase()}
      </span>
      <ChevronRight className="size-4 shrink-0 text-mist" strokeWidth={2.25} aria-hidden />
    </button>
  );
}
