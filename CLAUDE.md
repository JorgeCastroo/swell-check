@AGENTS.md

# Swell Check

Plano e regras de produto: `PLANO.md`.

## Convenções
- Interface em pt-BR; código em inglês.
- Regras de surf só em `src/lib/surf.ts`. Componente não faz conta de surf.
- Persistência só pelo store do zustand (`src/store/prefs.ts`).
- Direções: o número diz **de onde vem**. A seta aponta **para onde vai** (`rotate(from + 180)`). Correnteza é a exceção (já vem "para onde vai").
- Cores só por tokens (`globals.css`); cores dinâmicas via `src/lib/colors.ts`. Visual minimalista: sem bordas, cor só onde informa.
- Tudo que depende do navegador (localStorage, hora local, `?mock=1`) fica abaixo de `use(browser())` dentro de `<Suspense>` (Cache Components quebra o build com `new Date()` no servidor).
- `?mock=1` na URL usa dados de teste.
- Antes de cada commit: `npm run build`, `npm run lint` e `npx vitest run`.
- Conferir toda tela em 360 px.
