import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { DesignSystemDemo } from "@/components/DesignSystemDemo";
import { Button } from "@/components/ui/button";
import { RateBadge } from "@/components/surf/RateBadge";
import { ContentSkeleton } from "@/components/surf/Skeletons";

export const metadata: Metadata = { title: "Design system · Swell Check" };

const TOKENS = [
  { group: "Base", items: [
    ["abyss", "fundo"],
    ["deep", "superfície"],
    ["reef", "superfície ativa"],
    ["line", "divisória"],
    ["foam", "texto e botão principal"],
    ["mist", "texto secundário"],
  ] },
  { group: "Destaque (uso pontual)", items: [
    ["sea", "tamanho do mar"],
    ["swell", "maré"],
    ["sand", "favoritas"],
    ["coral", "hora escolhida"],
  ] },
  { group: "Vento", items: [
    ["offshore", "terral"],
    ["cross", "lateral"],
    ["onshore", "maral"],
    ["calm", "sem vento"],
  ] },
];

const RATES = [
  { key: "flat", label: "Flat", score: 0.5 },
  { key: "poor", label: "Ruim", score: 2.1 },
  { key: "weak", label: "Fraco", score: 3.8 },
  { key: "fair", label: "Regular", score: 5.2 },
  { key: "good", label: "Bom", score: 6.9 },
  { key: "great", label: "Muito bom", score: 8.1 },
  { key: "epic", label: "Épico", score: 9.4 },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-mist">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <main className="mx-auto max-w-md space-y-10 px-5 pt-[max(env(safe-area-inset-top),2rem)] pb-16">
      <header className="space-y-4">
        <Image src="/logo.webp" alt="Swell Check" width={48} height={48} className="size-12 rounded-xl" priority />
        <div>
          <h1 className="text-[1.75rem] leading-tight font-semibold">Design system</h1>
          <p className="text-mist">Azul-marinho, pouca cor, feito para o celular.</p>
        </div>
      </header>

      <Section title="Princípios">
        <ul className="space-y-2 text-sm text-foam">
          <li>Uma coluna, largura de celular, sem bordas: superfícies e divisórias.</li>
          <li>Cor só onde informa: tipo de vento, nota e a hora escolhida.</li>
          <li>Botão principal branco; o resto é texto ou superfície.</li>
          <li>Números grandes em Barlow Condensed; texto em Barlow.</li>
        </ul>
      </Section>

      {TOKENS.map(({ group, items }) => (
        <Section key={group} title={group}>
          <ul className="divide-y divide-line">
            {items.map(([token, use]) => (
              <li key={token} className="flex items-center gap-3 py-3">
                <span className="size-8 shrink-0 rounded-lg ring-1 ring-line" style={{ backgroundColor: `var(--color-${token})` }} />
                <span className="flex-1 font-mono text-sm text-foam">{token}</span>
                <span className="text-sm text-mist">{use}</span>
              </li>
            ))}
          </ul>
        </Section>
      ))}

      <Section title="Nota">
        <div className="space-y-2">
          {RATES.map((r) => (
            <RateBadge key={r.key} score={r.score} rate={r.key} label={r.label} />
          ))}
        </div>
      </Section>

      <Section title="Tipografia">
        <p className="font-display text-[4.25rem] leading-[0.95] font-semibold tracking-tight tabular-nums">
          0,6–0,9<span className="ml-1.5 text-2xl font-medium text-mist">m</span>
        </p>
        <p className="text-[1.75rem] leading-tight font-semibold">Título 28/600</p>
        <p className="text-lg">Texto grande 18 · Cintura</p>
        <p className="text-base">Texto 16 · usado em listas e valores</p>
        <p className="text-sm text-mist">Secundário 14 · rótulos e legendas</p>
      </Section>

      <Section title="Botões">
        <div className="space-y-2">
          <Button className="h-14 w-full rounded-2xl text-base">Principal</Button>
          <Button variant="secondary" className="h-12 w-full rounded-xl">Secundário</Button>
          <Button variant="ghost" className="h-12 w-full rounded-xl">Fantasma</Button>
        </div>
      </Section>

      <Section title="Carregando">
        <ContentSkeleton />
      </Section>

      <Suspense fallback={<ContentSkeleton />}>
        <DesignSystemDemo />
      </Suspense>
    </main>
  );
}
