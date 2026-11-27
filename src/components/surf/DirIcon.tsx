import { Navigation2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DirIconProps {
  /** Direção em graus. Por padrão, "de onde vem" (padrão meteorológico). */
  deg: number | null;
  /** "from": vira a seta para onde vai (deg + 180). "to": usa deg direto (correnteza). */
  mode?: "from" | "to";
  className?: string;
  color?: string;
}

/** Seta lucide Navigation2 girada para onde o vento/ondulação VAI. */
export function DirIcon({ deg, mode = "from", className, color }: DirIconProps) {
  if (deg == null) return null;
  const rotation = mode === "from" ? deg + 180 : deg;
  return (
    <Navigation2
      aria-hidden
      strokeWidth={2.25}
      fill="currentColor"
      fillOpacity={0.25}
      className={cn("size-4 shrink-0 transition-transform", className)}
      style={{ transform: `rotate(${rotation}deg)`, color }}
    />
  );
}
