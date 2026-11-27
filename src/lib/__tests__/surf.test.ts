import { describe, expect, it } from "vitest";
import {
  angleDiff,
  assessHour,
  bestHour,
  bodyLabel,
  compassLabel,
  dayScore,
  findSwells,
  periodFactor,
  rate,
  rateLabel,
  sizeFactor,
  sizeName,
  surfSize,
  swellAtBeach,
  swellExposure,
  tideEvents,
  tideTrend,
  windKind,
  windQuality,
} from "@/lib/surf";
import { buildMock } from "@/lib/mock";
import { getSpot } from "@/lib/spots";
import type { SwellComponent } from "@/lib/types";

const FACING = 150; // terral vem de 330°
const none: SwellComponent = { height: null, direction: null, period: null };

describe("angleDiff", () => {
  it("usa o menor ângulo", () => {
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(0, 180)).toBe(180);
    expect(angleDiff(-30, 330)).toBe(0);
    expect(angleDiff(720, 90)).toBe(90);
  });
});

describe("windKind", () => {
  it("abaixo de 7 km/h é sem vento", () => {
    expect(windKind(6.9, 330, FACING)).toBe("calm");
    expect(windKind(7, 330, FACING)).toBe("offshore");
  });
  it("limite de 50° entre terral e lateral", () => {
    expect(windKind(12, 330 + 50, FACING)).toBe("offshore");
    expect(windKind(12, 330 - 50, FACING)).toBe("offshore");
    expect(windKind(12, 330 + 51, FACING)).toBe("cross");
  });
  it("limite de 130° entre lateral e maral", () => {
    expect(windKind(12, 330 + 130, FACING)).toBe("cross");
    expect(windKind(12, 330 + 131, FACING)).toBe("onshore");
    expect(windKind(12, FACING, FACING)).toBe("onshore");
  });
});

describe("windQuality", () => {
  it("sem vento vale 1", () => expect(windQuality("calm", 3)).toBe(1));
  it("terral", () => {
    expect(windQuality("offshore", 20)).toBe(1);
    expect(windQuality("offshore", 20.1)).toBe(0.75);
    expect(windQuality("offshore", 30)).toBe(0.75);
    expect(windQuality("offshore", 31)).toBe(0.5);
  });
  it("lateral", () => {
    expect(windQuality("cross", 10)).toBe(0.8);
    expect(windQuality("cross", 16)).toBe(0.55);
    expect(windQuality("cross", 24)).toBe(0.3);
    expect(windQuality("cross", 25)).toBe(0.15);
  });
  it("maral", () => {
    expect(windQuality("onshore", 10)).toBe(0.6);
    expect(windQuality("onshore", 15)).toBe(0.35);
    expect(windQuality("onshore", 22)).toBe(0.15);
    expect(windQuality("onshore", 23)).toBe(0.05);
  });
});

describe("swellAtBeach", () => {
  it("de frente usa a fórmula cheia", () => {
    expect(swellAtBeach({ height: 1, direction: FACING, period: 10 }, FACING)).toBeCloseTo(0.7);
  });
  it("bloqueia com ângulo ≥ 100°", () => {
    expect(swellAtBeach({ height: 2, direction: FACING + 100, period: 12 }, FACING)).toBe(0);
    expect(swellAtBeach({ height: 2, direction: FACING + 99, period: 12 }, FACING)).toBeGreaterThan(0);
  });
  it("dado faltando vale 0", () => {
    expect(swellAtBeach(none, FACING)).toBe(0);
    expect(swellAtBeach({ height: 1, direction: FACING, period: null }, FACING)).toBe(0);
  });
  it("de lado chega menor", () => {
    const front = swellAtBeach({ height: 1, direction: FACING, period: 10 }, FACING);
    const side = swellAtBeach({ height: 1, direction: FACING + 60, period: 10 }, FACING);
    expect(side).toBeLessThan(front);
  });
});

describe("surfSize", () => {
  const hour = {
    wave: none,
    swell1: { height: 1, direction: FACING, period: 10 },
    swell2: { height: 1, direction: FACING, period: 10 },
    windWave: none,
  };
  it("soma quadrática e exposure", () => {
    const s = surfSize(hour, { facing: FACING, exposure: 1 });
    expect(s.total).toBeCloseTo(0.7 * Math.SQRT2);
    const s2 = surfSize(hour, { facing: FACING, exposure: 1.2 });
    expect(s2.total).toBeCloseTo(0.7 * Math.SQRT2 * 1.2);
  });
  it("faixa de ×0,8 a ×1,25", () => {
    const s = surfSize(hour, { facing: FACING, exposure: 1 });
    expect(s.min).toBeCloseTo(s.total * 0.8);
    expect(s.max).toBeCloseTo(s.total * 1.25);
  });
  it("sem componentes usa a onda total", () => {
    const s = surfSize({ wave: { height: 1, direction: FACING, period: 10 }, swell1: none, swell2: none, windWave: none }, { facing: FACING, exposure: 1 });
    expect(s.total).toBeCloseTo(0.7);
  });
});

describe("bodyLabel", () => {
  it("faixas de corpo", () => {
    expect(bodyLabel(0.19)).toBe("Flat");
    expect(bodyLabel(0.2)).toBe("Canela");
    expect(bodyLabel(0.6)).toBe("Cintura");
    expect(bodyLabel(1.89)).toBe("Cabeça");
    expect(bodyLabel(2.4)).toBe("Meio metro acima");
    expect(bodyLabel(2.5)).toBe("Grande");
  });
});

describe("rate", () => {
  it("peso do tamanho cresce aos poucos", () => {
    expect(sizeFactor(0.19)).toBe(0);
    expect(sizeFactor(0.3)).toBeCloseTo(0.15);
    expect(sizeFactor(0.65)).toBeCloseTo(0.55);
    expect(sizeFactor(1.2)).toBeCloseTo(0.82);
    expect(sizeFactor(2)).toBe(1);
    expect(sizeFactor(2.8)).toBe(1);
    expect(sizeFactor(5)).toBe(0.6);
    // monotônico até 2 m
    for (let m = 0.2; m < 2; m += 0.05) expect(sizeFactor(m + 0.05)).toBeGreaterThanOrEqual(sizeFactor(m));
  });
  it("peso do período", () => {
    expect(periodFactor(null)).toBe(0.3);
    expect(periodFactor(5)).toBe(0.3);
    expect(periodFactor(10)).toBeCloseTo(0.75);
    expect(periodFactor(11)).toBeCloseTo(0.825);
    expect(periodFactor(14)).toBe(1);
    expect(periodFactor(18)).toBe(1);
  });
  it("nota máxima e flat", () => {
    expect(rate(2, 14, 1)).toBeCloseTo(10);
    expect(rate(0.15, 14, 1)).toBe(0);
    expect(rate(2, 14, 0)).toBeCloseTo(2.5);
  });
  it("meio metrão com terral é regular, um metro limpo é bom", () => {
    expect(rateLabel(rate(0.7, 10, 1)).key).toBe("fair");
    expect(rateLabel(rate(1, 11, 1)).key).toBe("good");
    const s = rate(0.65, 10, 1);
    expect(rateLabel(s).key).not.toBe("epic");
    expect(s).toBeLessThan(6);
  });
  it("épico precisa de tamanho, período e vento bom", () => {
    expect(rateLabel(rate(1.8, 13, 1)).key).toBe("epic");
    expect(rateLabel(rate(1.8, 13, 0.3)).key).not.toBe("epic");
    expect(rateLabel(rate(1.8, 8, 1)).key).not.toBe("epic");
    expect(rateLabel(rate(1, 13, 1)).key).not.toBe("epic");
  });
  it("rótulos", () => {
    expect(rateLabel(0.99).label).toBe("Flat");
    expect(rateLabel(1).label).toBe("Ruim");
    expect(rateLabel(3).label).toBe("Fraco");
    expect(rateLabel(4.5).label).toBe("Regular");
    expect(rateLabel(6).label).toBe("Bom");
    expect(rateLabel(7.5).label).toBe("Muito bom");
    expect(rateLabel(8.99).key).toBe("great");
    expect(rateLabel(9).label).toBe("Épico");
  });
});

describe("sizeName", () => {
  it("nomes do surf", () => {
    expect(sizeName(0.1)).toBe("Flat");
    expect(sizeName(0.3)).toBe("Marola");
    expect(sizeName(0.4)).toBe("Merreca");
    expect(sizeName(0.6)).toBe("Meio metrinho");
    expect(sizeName(0.8)).toBe("Meio metrão");
    expect(sizeName(1)).toBe("Um metro");
    expect(sizeName(1.5)).toBe("Metro e meio");
    expect(sizeName(2)).toBe("Dois metros");
    expect(sizeName(2.5)).toBe("Grande");
  });
});

describe("dayScore", () => {
  it("média das 4 melhores horas de surf", () => {
    const items = [
      { time: "2026-11-26T03:00", score: 10 },
      { time: "2026-11-26T06:00", score: 9.5 },
      { time: "2026-11-26T07:00", score: 5 },
      { time: "2026-11-26T08:00", score: 5 },
      { time: "2026-11-26T09:00", score: 5 },
      { time: "2026-11-26T10:00", score: 2 },
    ];
    expect(dayScore(items)).toBeCloseTo((9.5 + 5 + 5 + 5) / 4);
    expect(rateLabel(dayScore(items)!).key).not.toBe("epic");
    expect(dayScore([{ time: "2026-11-26T22:00", score: 9 }])).toBeNull();
  });
});

describe("swellExposure", () => {
  it("faixas de entrada", () => {
    expect(swellExposure(FACING + 35, FACING)).toBe("front");
    expect(swellExposure(FACING - 36, FACING)).toBe("side");
    expect(swellExposure(FACING + 75, FACING)).toBe("side");
    expect(swellExposure(FACING + 76, FACING)).toBe("little");
    expect(swellExposure(FACING + 99, FACING)).toBe("little");
    expect(swellExposure(FACING + 100, FACING)).toBe("blocked");
  });
});

describe("maré", () => {
  const series = Array.from({ length: 30 }, (_, i) => ({
    time: `2026-11-26T${String(i % 24).padStart(2, "0")}:00`,
    level: Math.cos((2 * Math.PI * i) / 12),
  }));
  it("encontra cheias e secas", () => {
    const ev = tideEvents(series);
    expect(ev.map((e) => e.type)).toEqual(["low", "high", "low", "high"]);
    expect(ev[0].level).toBeCloseTo(-1);
    expect(ev[1].level).toBeCloseTo(1);
  });
  it("ignora buracos na série", () => {
    expect(tideEvents([{ time: "a", level: 1 }, { time: "b", level: null }, { time: "c", level: 0 }])).toEqual([]);
  });
  it("tendência pela hora seguinte", () => {
    expect(tideTrend(series, 0)).toBe("falling");
    expect(tideTrend(series, 7)).toBe("rising");
    expect(tideTrend(series, 29)).toBeNull();
  });
});

describe("bestHour", () => {
  const items = [
    { time: "2026-11-26T04:00", score: 9 },
    { time: "2026-11-26T06:00", score: 5 },
    { time: "2026-11-26T08:00", score: 7 },
    { time: "2026-11-26T18:00", score: 6 },
    { time: "2026-11-26T19:00", score: 10 },
  ];
  it("só nas horas de surf e a partir de agora", () => {
    expect(bestHour(items, "2026-11-26T00:00")?.time).toBe("2026-11-26T08:00");
    expect(bestHour(items, "2026-11-26T09:00")?.time).toBe("2026-11-26T18:00");
    expect(bestHour(items, "2026-11-26T19:00")).toBeNull();
  });
});

describe("compassLabel", () => {
  it("16 pontos em pt-BR", () => {
    expect(compassLabel(0)).toBe("N");
    expect(compassLabel(349)).toBe("N");
    expect(compassLabel(90)).toBe("L");
    expect(compassLabel(157)).toBe("SSE");
    expect(compassLabel(270)).toBe("O");
    expect(compassLabel(315)).toBe("NO");
  });
});

describe("mock", () => {
  it("10 dias, terral de manhã e maral à tarde", () => {
    const spot = getSpot("jaguaribe");
    const f = buildMock(spot, "2026-11-26");
    expect(f.hours).toHaveLength(10 * 24);
    expect(f.days).toHaveLength(10);
    const morning = assessHour(f.hours[6], spot);
    const afternoon = assessHour(f.hours[15], spot);
    expect(morning.windKind).toBe("offshore");
    expect(afternoon.windKind).toBe("onshore");
    expect(tideEvents(f.hours.map((h) => ({ time: h.time, level: h.seaLevel }))).length).toBeGreaterThan(20);
  });
});

describe("mock com a nova nota", () => {
  it("nem todo dia é épico", () => {
    const spot = getSpot("jaguaribe");
    const f = buildMock(spot, "2026-11-26");
    const assessed = f.hours.map((h) => assessHour(h, spot));
    const labels = f.days.map((d) => rateLabel(dayScore(assessed.filter((a) => a.time.startsWith(d.date)))!).key);
    expect(labels.filter((k) => k === "epic").length).toBeLessThan(labels.length);
  });
});

describe("findSwells", () => {
  const spot = { facing: FACING, exposure: 1 };
  const base = buildMock(getSpot("jaguaribe"), "2026-11-26").hours[0];
  const east = { height: 0.8, direction: 90, period: 5.5 };
  const hourAt = (i: number, s1: SwellComponent, s2: SwellComponent) => ({
    ...base,
    time: `2026-11-${String(26 + Math.floor(i / 24)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00`,
    swell1: s1,
    swell2: s2,
  });
  const scores = (hs: { time: string }[]) => hs.map((h) => ({ time: h.time, score: 5 }));

  it("só ondulação de vento não é swell", () => {
    const hs = Array.from({ length: 48 }, (_, i) => hourAt(i, east, none));
    expect(findSwells(hs, spot, scores(hs))).toEqual([]);
  });

  it("segue o swell mesmo quando ele troca de swell 1 para swell 2", () => {
    const ground = { height: 0.9, direction: 165, period: 12 };
    const hs = Array.from({ length: 30 }, (_, i) => (i % 2 ? hourAt(i, ground, east) : hourAt(i, east, ground)));
    const ev = findSwells(hs, spot, scores(hs));
    expect(ev).toHaveLength(1);
    expect(ev[0].start).toBe(hs[0].time);
    expect(ev[0].end).toBe(hs[29].time);
    expect(ev[0].entry).toBe("front");
    expect(ev[0].maxPeriod).toBe(12);
  });

  it("separa swells de direções diferentes e ignora os curtos", () => {
    const sse = { height: 0.9, direction: 165, period: 12 };
    const ene = { height: 0.9, direction: 100, period: 10 };
    const hs = [
      ...Array.from({ length: 10 }, (_, i) => hourAt(i, sse, east)),
      ...Array.from({ length: 10 }, (_, i) => hourAt(10 + i, ene, east)),
      ...Array.from({ length: 10 }, (_, i) => hourAt(20 + i, east, none)),
      ...Array.from({ length: 3 }, (_, i) => hourAt(30 + i, sse, east)),
    ];
    const ev = findSwells(hs, spot, scores(hs));
    expect(ev.map((e) => Math.round(e.peak.direction))).toEqual([165, 100]);
  });

  it("acha os dois swells do mock, com melhor dia", () => {
    const s = getSpot("jaguaribe");
    const f = buildMock(s, "2026-11-26");
    const ev = findSwells(f.hours, s, f.hours.map((h) => assessHour(h, s)));
    expect(ev).toHaveLength(2);
    expect(ev[0].peak.time.slice(0, 10)).toBe("2026-11-28");
    expect(ev[0].maxPeriod).toBeGreaterThanOrEqual(12);
    expect(ev[1].start > ev[0].end).toBe(true);
    expect(ev[0].bestDay).not.toBeNull();
  });
});

describe("findSwells: chegada de swell novo", () => {
  it("separa quando o período pula para cima, mesmo com a mesma direção", () => {
    const s = getSpot("jaguaribe");
    const base = buildMock(s, "2026-11-26").hours[0];
    const east = { height: 0.8, direction: 90, period: 5.5 };
    const mk = (i: number, period: number) => ({
      ...base,
      time: `2026-11-${String(26 + Math.floor(i / 24)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00`,
      swell1: { height: 1, direction: 165, period },
      swell2: east,
    });
    // Swell velho encurtando de 12 para 8,5 s; depois chega um novo com 13 s.
    const hs = [...Array.from({ length: 12 }, (_, i) => mk(i, 12 - i * 0.3)), ...Array.from({ length: 12 }, (_, i) => mk(12 + i, 13 - i * 0.2))];
    const ev = findSwells(hs, s, hs.map((h) => ({ time: h.time, score: 5 })));
    expect(ev).toHaveLength(2);
    expect(ev[1].start).toBe(hs[12].time);
  });
});

describe("findSwells: fragmentos", () => {
  it("junta um pedaço curto ao swell anterior", () => {
    const s = getSpot("jaguaribe");
    const base = buildMock(s, "2026-11-26").hours[0];
    const east = { height: 0.8, direction: 90, period: 5.5 };
    const mk = (i: number, period: number) => ({
      ...base,
      time: `2026-11-${String(26 + Math.floor(i / 24)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00`,
      swell1: { height: 1, direction: 165, period },
      swell2: east,
    });
    // 30 h de swell encurtando até ~8 s; some por 15 h e volta com 9,5 s por 8 h (cauda).
    const hs = [...Array.from({ length: 30 }, (_, i) => mk(i, 12 - i * 0.13)), ...Array.from({ length: 8 }, (_, i) => mk(45 + i, 9.5))];
    const ev = findSwells(hs, s, hs.map((h) => ({ time: h.time, score: 5 })));
    expect(ev).toHaveLength(1);
    expect(ev[0].end).toBe(hs[37].time);
    // Com período bem maior, é um swell novo e fica separado.
    const fresh = [...hs.slice(0, 30), ...Array.from({ length: 8 }, (_, i) => mk(45 + i, 13))];
    expect(findSwells(fresh, s, fresh.map((h) => ({ time: h.time, score: 5 })))).toHaveLength(2);
  });
});
