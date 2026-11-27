# Plano do MVP: Swell Check

App de previsão de surf para mim e a galera.
**Foco:** vento (velocidade e direção em relação à praia) e tamanho do mar.
**Apoio:** ondulações, maré, tempo, nascer e pôr do sol.

> **Como usar no Claude Code**
> 1. Peça: *"Leia o PLANO.md e execute a Fase N. Ao terminar, rode build e lint e me mostre o resultado."*
> 2. Revise no navegador, faça o commit e só então peça a próxima fase.
>
> **Status:** Fases 1–4 feitas (com redesign minimalista e tela de primeiro acesso). Próximas: 5 e 6.

---

## 1. Stack

| Camada | Escolha | Por quê |
|---|---|---|
| Framework | **Next.js 16** (App Router, Cache Components) + TypeScript | Deploy grátis na Vercel e vira PWA fácil |
| Estilo | **Tailwind CSS v4** | Os tokens do design system ficam em `@theme` |
| Componentes | **shadcn/ui** (Radix por baixo) | Button, Card, Tabs, ToggleGroup, Drawer, Badge, Skeleton, Tooltip, Chart |
| Ícones | **lucide-react** | O `Navigation2` girado serve de seta de vento e ondulação |
| Gráficos | **Recharts** via `shadcn chart` | Gráficos de vento, mar e maré, com tema dos tokens |
| Mapa | **Leaflet** + react-leaflet, tiles Esri Dark Gray (sem chave), Nominatim (busca) e Overpass (linha da costa) | Pins por praia; tiles tingidos de azul no CSS. CARTO passou a exigir chave |
| Gaveta mobile | **vaul** (Drawer do shadcn) | Seletor de praia e unidades abrem de baixo, como app nativo |
| Busca de dados | **TanStack Query** | Cache, `staleTime` de 30 min, retry, estado de carregando e erro |
| Estado salvo | **zustand** + `persist` (localStorage) | Praia, favoritas, unidades, calibração e primeiro acesso |
| Datas | **date-fns** + `date-fns-tz` | Fuso por praia (`America/Bahia`) |
| Testes | **Vitest** | Regras de surf em funções puras |

**Bússola:** anel do Recharts (`PieChart` com 16 fatias) pintado por tipo de vento em relação à praia; no centro, o `Navigation2` girado para onde o vento vai.

---

## 2. Dados: Open-Meteo

Grátis, sem chave, com CORS: chamada direto do navegador.

**Mar** (`https://marine-api.open-meteo.com/v1/marine`)
```
?latitude={lat}&longitude={lon}&timezone={tz}&forecast_days=10
&hourly=wave_height,wave_direction,wave_period,
swell_wave_height,swell_wave_direction,swell_wave_period,
secondary_swell_wave_height,secondary_swell_wave_direction,secondary_swell_wave_period,
wind_wave_height,wind_wave_direction,wind_wave_period,
sea_level_height_msl,sea_surface_temperature,
ocean_current_velocity,ocean_current_direction
```

**Tempo e vento** (`https://api.open-meteo.com/v1/forecast`)
```
?latitude={lat}&longitude={lon}&timezone={tz}&forecast_days=10&wind_speed_unit=kmh
&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m,
apparent_temperature,precipitation_probability,precipitation,cloud_cover,uv_index,is_day
&daily=sunrise,sunset,uv_index_max
```

**Cuidados:**
- Junte as duas respostas pelo campo `time`.
- A ondulação vai só até ~10 dias (depois vem vazio): corte o fim da série sem dado de mar.
- A API ordena swell 1 e swell 2 por energia, então eles trocam de lugar quando um swell novo cresce.
- Se a API de mar der 400, tente de novo com a lista mínima: `wave_*`, `swell_wave_*` e `wind_wave_height`.
- Direções dizem **de onde vem**. A correnteza é a exceção: diz **para onde vai**.
- `ocean_current_velocity` vem em km/h.
- A maré é estimada pelo modelo: mostrar "para precisão, use a tábua da Marinha".

---

## 3. Praias (coordenadas aproximadas, calibrar na Fase 5)

`facing` é a direção para onde a praia olha (o mar). Terral = `facing + 180`.
`exposure` é o multiplicador de tamanho (1 = normal).

| id | Nome | Região | lat | lon | facing | exposure |
|---|---|---|---|---|---|---|
| jaguaribe | Jaguaribe | Salvador, BA | -12.9577 | -38.3896 | 150 | 1.0 |
| itapua | Itapuã | Salvador, BA | -12.9565 | -38.3535 | 145 | 1.0 |
| stella-maris | Stella Maris | Salvador, BA | -12.9405 | -38.3315 | 130 | 1.05 |
| flamengo | Flamengo | Salvador, BA | -12.9255 | -38.3165 | 130 | 1.05 |
| ipitanga | Ipitanga | Lauro de Freitas, BA | -12.8945 | -38.2985 | 125 | 1.0 |
| busca-vida | Busca Vida | Camaçari, BA | -12.8625 | -38.2595 | 125 | 1.05 |
| frances | Praia do Francês | Marechal Deodoro, AL | -9.7712 | -35.8385 | 110 | 1.0 |

Fuso: `America/Bahia` (Francês: `America/Maceio`). Sem favoritas padrão: cada um marca as suas.

---

## 4. Regras de surf (`src/lib/surf.ts`, funções puras e com teste)

**Vento em relação à praia**
- Abaixo de 7 km/h → **sem vento** (nota 1,0).
- `d = diferença angular(vento, facing+180)`: `d ≤ 50°` terral · `d ≤ 130°` lateral · maior: maral.

**Peso do vento** (0 a 1):

| Tipo | Faixas de velocidade |
|---|---|
| Terral | ≤ 20 km/h: 1 · ≤ 30: 0,75 · acima: 0,5 |
| Lateral | ≤ 10: 0,8 · ≤ 16: 0,55 · ≤ 24: 0,3 · acima: 0,15 |
| Maral | ≤ 10: 0,6 · ≤ 15: 0,35 · ≤ 22: 0,15 · acima: 0,05 |

**Tamanho que chega na praia**
1. Para cada componente (swell 1, swell 2, mar de vento):
   `altura × (0,2 + 0,05 × período) × √cos(0,9 × ângulo entre a ondulação e o facing)`. Com ângulo ≥ 100° vale 0.
2. Total = `√(soma dos quadrados)` × `exposure`.
3. Faixa exibida: de ×0,8 a ×1,25.

**Nome do surf (principal):** Flat < 0,2 m · Marola < 0,35 · Merreca < 0,5 · Meio metrinho < 0,65 · Meio metrão < 0,85 · Um metro < 1,2 · Metro e meio < 1,6 · Dois metros < 2,2 · Grande.

**Corpo (secundário):** Flat < 0,2 m · Canela < 0,4 · Joelho < 0,6 · Cintura < 0,9 · Peito < 1,2 · Ombro < 1,5 · Cabeça < 1,9 · Meio metro acima < 2,5 · Grande.

**Nota de 0 a 10:** `10 × tam × (0,4 + 0,6 × per) × (0,25 + 0,75 × vento)`
- `tam` (interpolado): 0,2 m → 0 · 0,3 → 0,15 · 0,5 → 0,45 · 0,8 → 0,65 · 1,2 → 0,82 · 1,6 → 0,93 · 2,0 a 2,8 → 1 · 3,5 → 0,8 · 4,5+ → 0,6
- `per` (período do swell principal, interpolado): ≤ 6 s → 0,3 · 8 → 0,55 · 10 → 0,75 · 12 → 0,9 · ≥ 14 → 1
- Referências: meio metrão com terral e 10 s ≈ 4,7 (Regular) · um metro limpo com 11 s ≈ 6,6 (Bom) · 1,8 m, 13 s, terral ≈ 9,4 (Épico).

**Rótulos:** < 1 Flat · < 3 Ruim · < 4,5 Fraco · < 6 Regular · < 7,5 Bom · < 9 Muito bom · acima Épico

**Nota do dia:** média das 4 melhores horas de surf (5h–18h). Um horário bom sozinho não faz o dia épico.

**A ondulação entra?** Diferença entre a direção dela e o `facing`: ≤ 35° de frente · ≤ 75° de lado · < 100° entra pouco · maior: bloqueada.

**Maré:** cheias e secas são máximos e mínimos locais da série horária; tendência pela hora seguinte.

**Próximos swells** (`findSwells`): em cada hora, pega a partição (swell 1 ou 2) com período ≥ 8 s que mais entrega na praia; conta se entregar ≥ 0,3 m. Agrupa horas seguidas (buraco ≤ 12 h) com direção parecida (≤ 40°); um pulo de período ≥ 3 s marca um swell novo chegando. Trechos logo depois (≤ 24 h), na mesma direção e sem pulo de período, viram cauda do anterior. Precisa de ≥ 6 horas. Cada swell mostra direção, altura no mar, período, como entra, pico (~tamanho na praia) e o melhor dia pela nota do dia. Depois de 5 dias: "tendência".

**Horas de surf:** 5h às 18h. "Melhor horário" = maior nota a partir de agora, nesse intervalo. Depois das 18h, mostra a melhor hora de amanhã.

---

## 5. Design system

**Direção:** minimalista, azul-marinho, feito para o celular. Dark-first (a gente olha de madrugada).
- Uma coluna (`max-w-md`), sem bordas: superfícies (`deep`) e divisórias (`line`).
- Cor só onde informa: tipo de vento, nota e a hora escolhida. O resto é branco e cinza-azulado.
- Botão principal branco (`foam`) com texto `abyss`.
- Rótulos em minúsculas, `text-sm text-mist`. Nada de caixa-alta espaçada.

**Tokens** (`src/app/globals.css`, `@theme`):

| Token | Valor | Uso |
|---|---|---|
| `abyss` | #060c1c | fundo |
| `deep` | #0c1630 | superfície |
| `reef` | #15224a | superfície ativa, input |
| `line` | #1c2a52 | divisória |
| `foam` | #f2f5fa | texto, botão principal |
| `mist` | #8d9ab6 | texto secundário |
| `sea` | #5fd4e6 | tamanho do mar (pontual) |
| `swell` | #3b74d8 | maré |
| `sand` | #f1d9a7 | favoritas |
| `coral` | #ff7a5c | hora escolhida nos gráficos |

| Nota | Cor | Vento | Cor |
|---|---|---|---|
| Flat | #4b6470 | Terral (`offshore`) | #2fbf71 |
| Ruim | #e5534b | Lateral (`cross`) | #f2b33a |
| Fraco | #f07f3c | Maral (`onshore`) | #e5534b |
| Regular | #f2b33a | Sem vento (`calm`) | #5fb3c8 |
| Bom | #2fbf71 | | |
| Muito bom | #1fb5d6 | | |
| Épico | #a67cff | | |

**Fontes** (`@fontsource`, offline): *Barlow Condensed* 600/700 para números grandes; *Barlow* 400/500/600 para o resto.

**Regras:** nada de hex solto nos componentes (só tokens, via `src/lib/colors.ts` quando dinâmico) · ícones lucide com `strokeWidth` 2 a 2,25 · alvos de toque ≥ 44 px · inputs com 16 px · `tabular-nums` · tudo cabe em 360 px · respeitar `prefers-reduced-motion`.

**Página `/design-system`:** princípios, tokens, nota, tipografia, botões e componentes com dados de teste.

---

## 6. Telas

**Primeiro acesso** (`Onboarding`): logo, "Qual é a sua praia?", botão **Usar minha localização** (só pede permissão ao tocar; ordena as praias pela distância e oferece "Continuar com {mais perto}") e a lista para escolher na mão. A escolha vira a praia atual (nada vem favoritado).

**Tela principal** (coluna única):
```
Header fixo: Ipitanga ˅ (abre gaveta de praias: busca, localização, favoritar) · [ajustes] (unidades)
Favoritas: chips com as outras favoritas
Dias: 7 colunas "Hoje 0,6–0,8 · Regular" (nota do dia) com barrinha colorida pelas notas
Slider de hora: arrastar troca a hora; a trilha mostra a nota de cada hora do dia
Hero: "Agora · 6h" / 0,6–0,9 m / Meio metrão · cintura / Ondulação de SE · 10 s / ● Regular 4,7/10
Vento: bússola + 12 km/h · Terral · de NO · rajada 18
Melhor hora hoje: 6h · 0,8 m · terral ›
Próximos swells: cards "Sáb 28 → Seg 30 · SSE 1,4 m 13 s · pico dom ~0,9 m na praia · melhor dia" — tocar abre o melhor dia
Gráficos (segmentado): Vento | Mar | Maré — tocar troca a hora; linha coral na hora escolhida
Ondulações: swell 1, swell 2, mar de vento, correnteza
Tempo: água, ar, chuva, UV, nuvens, nascer, pôr do sol
Rodapé: logo, Swell Check e © do ano
```

**Mapa** (`/mapa`, botão no header): mapa escuro com um pin por praia (cor = nota, número = tamanho na praia, seta = para onde o vento vai, cor da seta = tipo de vento). Embaixo: dias, slider de hora e o card da praia tocada com "Ver previsão". Enquadra as praias a até 150 km da praia atual. Usa o mesmo cache de previsão de cada praia.
- **Busca:** praias cadastradas na hora; Enter (ou "Buscar … no mapa") busca qualquer lugar no Nominatim (OpenStreetMap), ordenado pela distância até onde o mapa está olhando. Tocar num resultado voa até lá.
- **Qualquer ponto da orla:** tocar no mapa (ou "Ver previsão aqui" com zoom ≥ 12) pega a linha da costa no Overpass (OSM), acha o trecho mais perto (até 3 km) e calcula para onde a praia olha: no OSM a terra fica à esquerda da costa, então `facing = rumo do trecho + 90°`. Se o Overpass cair, copia a orientação da praia cadastrada mais perto (até 40 km) e avisa "estimado". Em pontas de terra a conta pode errar: "ajustar" deixa escolher entre 8 direções.
- **Salvar praia:** vira uma praia sua (zustand `customSpots`), aparece na gaveta, no mapa e na tela principal. Apaga pela lixeira na gaveta.

**Estados:** skeleton no formato da tela · erro com "Tentar de novo" · sem conexão com cache: aviso e última previsão · sem maré: mensagem no lugar do gráfico.

---

## 7. Estrutura

```
src/
  app/        layout.tsx · page.tsx · providers.tsx · globals.css · design-system/page.tsx
  components/
    ui/       gerados pelo shadcn
    surf/     Onboarding · SpotList · SpotDrawer · SettingsDrawer · DayPicker · ConditionsHero
              WindCompass · DirIcon · RateBadge · BestTime · ForecastTabs · SwellList · WeatherGrid · Skeletons
    charts/   WindChart · WaveChart · TideChart · shared
    SurfApp.tsx           orquestra: primeiro acesso, praia, dia e hora
    DesignSystemDemo.tsx
  lib/        types · spots · surf · openmeteo · mock · format · colors · utils
  store/      prefs.ts (zustand + persist)
  hooks/      useForecast · useNow · useLocation
  lib/__tests__/surf.test.ts
```

---

## 8. Fases

### Fase 1–4: feitas
Projeto e design system · dados e regras com testes · estado e busca · tela principal. `?mock=1` usa dados de teste.

### Fase 5: Validar com dados reais
- Abrir sem `?mock` e conferir todas as praias.
- Num dia de terral conhecido, conferir se a seta sai da fatia verde. Se não, ajustar o `facing` de 5° em 5°.
- Durante 1–2 semanas, anotar previsão × realidade e ajustar `exposure`.
- Ajustar as curvas `SIZE_CURVE` e `PERIOD_CURVE` (em `surf.ts`) com o que a galera achar das notas.
- **Prompt:**
  > Adicione nas configurações, por praia, um slider de facing (60–220°) e um de exposure (0,6–1,4), salvos no zustand (`calibration`, já existe) e usados no cálculo.

### Fase 6: No ar para a galera
**Prompt:**
> Transforme em PWA: app/manifest.ts (nome, ícones 192 e 512, display standalone, theme #060c1c) e metadata para iOS. Prepare o deploy na Vercel.

Depois: subir no GitHub, importar na Vercel e mandar o link no grupo. Cada um faz "Adicionar à Tela de Início".

### Depois do MVP (backlog)
- Explicação da nota: tocar mostra o peso de tamanho, período e vento.
- Selo "vale a pena" quando a nota passar de 6 numa favorita nos próximos 3 dias.
- Relatos da galera ("caí agora, tá X") com foto, no Supabase.
- Notificação push.
- Comparar previsão × relatos para recalibrar `exposure` automaticamente.
