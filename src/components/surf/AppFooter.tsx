import Image from "next/image";

/** Rodapé da marca. */
export function AppFooter({ year }: { year: string }) {
  return (
    <footer className="mt-4 flex flex-col items-center gap-3 border-t border-line pt-8 pb-2 text-center">
      <Image src="/logo.webp" alt="" width={40} height={40} className="size-10 rounded-xl opacity-90" />
      <div>
        <p className="text-base font-semibold text-foam">Swell Check</p>
        <p className="mt-0.5 text-xs text-mist">Feito pela galera, pra galera do surf.</p>
      </div>
      <p className="text-xs text-mist/70 tabular-nums">© {year} Swell Check</p>
    </footer>
  );
}
