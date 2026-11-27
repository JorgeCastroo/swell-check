import { RATE_COLOR } from "@/lib/colors";
import { fmt } from "@/lib/format";
import type { RateKey } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RateBadgeProps {
  score: number;
  rate: RateKey;
  label: string;
  className?: string;
}

/** Nota discreta: ponto colorido + rótulo + nota. */
export function RateBadge({ score, rate, label, className }: RateBadgeProps) {
  return (
    <p className={cn("flex items-center gap-2 text-sm", className)}>
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: RATE_COLOR[rate] }} aria-hidden />
      <span className="font-medium text-foam">{label}</span>
      <span className="tabular-nums text-mist">{fmt(score, 1)}/10</span>
    </p>
  );
}
