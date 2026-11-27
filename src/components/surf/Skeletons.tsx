import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto do conteúdo, no formato da tela. */
export function ContentSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Carregando previsão">
      <div className="flex gap-1 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-[4.75rem] shrink-0 rounded-xl bg-deep" />
        ))}
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-20 bg-deep" />
        <Skeleton className="h-16 w-48 bg-deep" />
        <Skeleton className="h-5 w-40 bg-deep" />
      </div>
      <Skeleton className="h-36 rounded-2xl bg-deep" />
      <Skeleton className="h-14 rounded-2xl bg-deep" />
      <Skeleton className="h-64 rounded-2xl bg-deep" />
    </div>
  );
}

/** Esqueleto da tela inteira (enquanto o app carrega no navegador). */
export function AppSkeleton() {
  return (
    <main className="mx-auto max-w-md px-5 pb-10">
      <div className="flex h-16 items-center justify-between">
        <Skeleton className="h-6 w-36 bg-deep" />
        <Skeleton className="size-10 rounded-full bg-deep" />
      </div>
      <ContentSkeleton />
    </main>
  );
}
