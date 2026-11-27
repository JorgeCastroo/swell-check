import type { DayInfo, Forecast, HourPoint, Spot } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** Soma dias a "yyyy-MM-dd" sem depender do fuso do navegador. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

const round = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits;
/** Ruído determinístico entre -1 e 1. */
const noise = (x: number) => Math.sin(x * 12.9898 + 78.233) * 0.5 + Math.sin(x * 4.1414) * 0.5;

export const MOCK_DAYS = 10;

/** Swells de fundo do mock (hora t desde o início). */
function groundswell(t: number) {
  const pulse = (center: number, width: number, peak: number) => peak * Math.exp(-(((t - center) / width) ** 2));
  const a = pulse(60, 26, 1.5); // chega no 2º dia, pico no 3º
  const b = pulse(170, 20, 0.9); // menor, no 7º dia
  const height = Math.max(0.05, a + b);
  // Período longo na chegada, encurtando depois do pico.
  const period = a >= b ? 13 - Math.max(0, (t - 40) / 14) : 12 - Math.max(0, (t - 155) / 12);
  return { height, direction: 165 + 4 * noise(t + 31), period: Math.max(7, period) };
}

/**
 * 10 dias de dados plausíveis para o litoral norte de Salvador:
 * terral de NO de manhã, maral de L à tarde, maré semidiurna,
 * ondulação de vento de leste (curta) o tempo todo e dois swells de fundo
 * de SSE: um grande chegando no 2º dia e um menor no 7º.
 */
export function buildMock(spot: Spot, startDate: string): Forecast {
  const hours: HourPoint[] = [];
  const days: DayInfo[] = [];

  for (let d = 0; d < MOCK_DAYS; d++) {
    const date = addDays(startDate, d);

    days.push({
      date,
      sunrise: `${date}T05:${pad(2 + (d % 3))}`,
      sunset: `${date}T17:${pad(38 + (d % 3))}`,
      uvMax: round(11 + noise(d + 50), 1),
    });

    for (let h = 0; h < 24; h++) {
      const t = d * 24 + h;
      const morning = h < 10;
      const afternoon = h >= 12 && h <= 19;

      // Vento: NO (315°) fraco de manhã, vira L/ESE (~115°) e aperta à tarde.
      let windDir: number;
      let windSpeed: number;
      if (morning) {
        windDir = 315 + 10 * noise(t);
        windSpeed = 9 + 4 * Math.sin((h / 10) * Math.PI) + 2 * noise(t + 3);
      } else if (afternoon) {
        windDir = 115 + 10 * noise(t + 7);
        windSpeed = 16 + 6 * Math.sin(((h - 12) / 8) * Math.PI) + 2 * noise(t + 5);
      } else if (h < 12) {
        windDir = 20 + 30 * (h - 10); // girando de N para NE/L
        windSpeed = 7 + 2 * noise(t);
      } else {
        windDir = 70 - 10 * (h - 20);
        windSpeed = 10 - (h - 20) + noise(t);
      }
      windDir = (windDir + 360) % 360;
      windSpeed = Math.max(2, windSpeed);

      const windWaveH = afternoon ? 0.3 + windSpeed / 60 : 0.15 + windSpeed / 120;
      // Ondulação de vento de leste, curta.
      const east = { height: 0.75 + 0.12 * noise(t + 11), direction: 90 + 5 * noise(t + 13), period: 5.5 + 0.4 * noise(t + 17) };
      // Swells de fundo de SSE: pulsos que chegam com período longo e vão encurtando.
      const g = groundswell(t);
      // Como a API: swell 1 é a partição com mais energia, swell 2 a outra.
      const [s1, s2] = g.height >= east.height ? [g, east] : [east, g];
      const waveH = Math.sqrt(s1.height ** 2 + s2.height ** 2 + windWaveH ** 2);

      // Maré semidiurna (~12,42 h), amplitude ~1 m.
      const tide = 1.0 * Math.cos((2 * Math.PI * (t - 3)) / 12.42) + 0.08 * Math.cos((2 * Math.PI * t) / 24);

      const rainChance = Math.max(0, Math.min(100, 20 + 25 * noise(t + 40) + (afternoon ? 10 : 0)));

      hours.push({
        time: `${date}T${pad(h)}:00`,
        wave: { height: round(waveH), direction: round(s1.direction, 0), period: round(s1.period, 1) },
        swell1: { height: round(s1.height), direction: round(s1.direction, 0), period: round(s1.period, 1) },
        swell2: { height: round(s2.height), direction: round(s2.direction, 0), period: round(s2.period, 1) },
        windWave: { height: round(windWaveH), direction: round(windDir, 0), period: round(3 + windSpeed / 8, 1) },
        seaLevel: round(tide),
        waterTemp: round(27 + 0.3 * noise(t + 60), 1),
        currentVelocity: round(1.2 + 0.6 * noise(t + 70), 1),
        currentDirection: 200,
        windSpeed: round(windSpeed, 1),
        windDirection: round(windDir, 0),
        windGusts: round(windSpeed * 1.4 + 2, 1),
        temperature: round(25 + 4 * Math.sin(((h - 8) / 24) * 2 * Math.PI), 1),
        apparentTemperature: round(27 + 5 * Math.sin(((h - 8) / 24) * 2 * Math.PI), 1),
        precipProbability: Math.round(rainChance),
        precipitation: rainChance > 45 ? round(rainChance / 60, 1) : 0,
        cloudCover: Math.round(Math.max(0, Math.min(100, 40 + 35 * noise(t + 90)))),
        uv: h >= 6 && h <= 17 ? round(Math.max(0, 11 * Math.sin(((h - 5) / 13) * Math.PI)), 1) : 0,
        isDay: h >= 5 && h <= 17,
      });
    }
  }

  return { spotId: spot.id, hours, days, fetchedAt: Date.now(), tideAvailable: true, source: "mock" };
}
