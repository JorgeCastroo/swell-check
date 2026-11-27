import { describe, expect, it } from "vitest";
import { bearing, facingFromCoastline } from "@/lib/coast";

describe("bearing", () => {
  it("norte, leste, sul", () => {
    expect(bearing({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(0);
    expect(bearing({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(90);
    expect(bearing({ lat: 1, lon: 0 }, { lat: 0, lon: 0 })).toBeCloseTo(180);
  });
});

describe("facingFromCoastline", () => {
  it("costa andando para o norte: mar à direita = leste", () => {
    const way = [
      { lat: -13, lon: -38.5 },
      { lat: -12.99, lon: -38.5 },
      { lat: -12.98, lon: -38.5 },
    ];
    const fit = facingFromCoastline({ lat: -12.99, lon: -38.51 }, [way])!;
    expect(fit.facing).toBe(90);
    expect(fit.snapped.lon).toBeCloseTo(-38.5);
    expect(fit.km).toBeGreaterThan(1);
    expect(fit.km).toBeLessThan(1.2);
  });

  it("costa de Salvador (rumo NE): praia olha para SSE, como Jaguaribe", () => {
    // Trecho Pituba → Itapuã, terra à esquerda (noroeste), mar à direita.
    const way = [
      { lat: -13.0, lon: -38.45 },
      { lat: -12.975, lon: -38.41 },
      { lat: -12.955, lon: -38.37 },
    ];
    const fit = facingFromCoastline({ lat: -12.97, lon: -38.40 }, [way])!;
    expect(fit.facing).toBeGreaterThan(135);
    expect(fit.facing).toBeLessThan(160);
  });

  it("sem costa, sem resultado", () => {
    expect(facingFromCoastline({ lat: 0, lon: 0 }, [])).toBeNull();
  });
});
