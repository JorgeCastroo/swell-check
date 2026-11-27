import type { DayInfo, Forecast, HourPoint, Spot } from "./types";

/** A API de mar entrega ondulação para ~10 dias; depois disso vem vazio. */
export const FORECAST_DAYS = 10;

const MARINE_URL = "https://marine-api.open-meteo.com/v1/marine";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const MARINE_FULL = [
  "wave_height", "wave_direction", "wave_period",
  "swell_wave_height", "swell_wave_direction", "swell_wave_period",
  "secondary_swell_wave_height", "secondary_swell_wave_direction", "secondary_swell_wave_period",
  "wind_wave_height", "wind_wave_direction", "wind_wave_period",
  "sea_level_height_msl", "sea_surface_temperature",
  "ocean_current_velocity", "ocean_current_direction",
];

const MARINE_MINIMAL = [
  "wave_height", "wave_direction", "wave_period",
  "swell_wave_height", "swell_wave_direction", "swell_wave_period",
  "wind_wave_height",
];

const WEATHER_HOURLY = [
  "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m", "temperature_2m",
  "apparent_temperature", "precipitation_probability", "precipitation", "cloud_cover", "uv_index", "is_day",
];

const WEATHER_DAILY = ["sunrise", "sunset", "uv_index_max"];

type Series = Record<string, (number | null)[] | string[] | undefined>;
interface OMResponse {
  hourly?: Series & { time: string[] };
  daily?: Series & { time: string[] };
}

export class ForecastError extends Error {}

function baseParams(spot: Spot): URLSearchParams {
  return new URLSearchParams({
    latitude: String(spot.lat),
    longitude: String(spot.lon),
    timezone: spot.tz,
    forecast_days: String(FORECAST_DAYS),
  });
}

async function getJson(url: string, signal?: AbortSignal): Promise<{ status: number; body: OMResponse | null }> {
  const res = await fetch(url, { signal });
  if (!res.ok) return { status: res.status, body: null };
  return { status: res.status, body: (await res.json()) as OMResponse };
}

async function fetchMarine(spot: Spot, signal?: AbortSignal): Promise<OMResponse | null> {
  const full = baseParams(spot);
  full.set("hourly", MARINE_FULL.join(","));
  const first = await getJson(`${MARINE_URL}?${full}`, signal);
  if (first.body) return first.body;
  if (first.status === 400) {
    const min = baseParams(spot);
    min.set("hourly", MARINE_MINIMAL.join(","));
    const second = await getJson(`${MARINE_URL}?${min}`, signal);
    if (second.body) return second.body;
  }
  throw new ForecastError(`Falha na API de mar (${first.status})`);
}

async function fetchWeather(spot: Spot, signal?: AbortSignal): Promise<OMResponse> {
  const p = baseParams(spot);
  p.set("wind_speed_unit", "kmh");
  p.set("hourly", WEATHER_HOURLY.join(","));
  p.set("daily", WEATHER_DAILY.join(","));
  const { status, body } = await getJson(`${WEATHER_URL}?${p}`, signal);
  if (!body) throw new ForecastError(`Falha na API de tempo (${status})`);
  return body;
}

function num(series: Series | undefined, key: string, i: number | undefined): number | null {
  if (!series || i == null) return null;
  const arr = series[key];
  const v = arr?.[i];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function str(series: Series | undefined, key: string, i: number): string | null {
  const v = series?.[key]?.[i];
  return typeof v === "string" ? v : null;
}

/** Junta mar + tempo pelo campo `time`. */
export function mergeForecast(spot: Spot, marine: OMResponse | null, weather: OMResponse, fetchedAt: number): Forecast {
  const wh = weather.hourly;
  const mh = marine?.hourly;
  const marineIndex = new Map<string, number>();
  mh?.time.forEach((t, i) => marineIndex.set(t, i));

  const allHours: HourPoint[] = (wh?.time ?? []).map((time, wi) => {
    const mi = marineIndex.get(time);
    const isDay = num(wh, "is_day", wi);
    return {
      time,
      wave: { height: num(mh, "wave_height", mi), direction: num(mh, "wave_direction", mi), period: num(mh, "wave_period", mi) },
      swell1: { height: num(mh, "swell_wave_height", mi), direction: num(mh, "swell_wave_direction", mi), period: num(mh, "swell_wave_period", mi) },
      swell2: {
        height: num(mh, "secondary_swell_wave_height", mi),
        direction: num(mh, "secondary_swell_wave_direction", mi),
        period: num(mh, "secondary_swell_wave_period", mi),
      },
      windWave: { height: num(mh, "wind_wave_height", mi), direction: num(mh, "wind_wave_direction", mi), period: num(mh, "wind_wave_period", mi) },
      seaLevel: num(mh, "sea_level_height_msl", mi),
      waterTemp: num(mh, "sea_surface_temperature", mi),
      currentVelocity: num(mh, "ocean_current_velocity", mi),
      currentDirection: num(mh, "ocean_current_direction", mi),
      windSpeed: num(wh, "wind_speed_10m", wi),
      windDirection: num(wh, "wind_direction_10m", wi),
      windGusts: num(wh, "wind_gusts_10m", wi),
      temperature: num(wh, "temperature_2m", wi),
      apparentTemperature: num(wh, "apparent_temperature", wi),
      precipProbability: num(wh, "precipitation_probability", wi),
      precipitation: num(wh, "precipitation", wi),
      cloudCover: num(wh, "cloud_cover", wi),
      uv: num(wh, "uv_index", wi),
      isDay: isDay == null ? null : isDay === 1,
    };
  });

  // Corta o fim da série onde a API de mar já não tem dado.
  let last = allHours.length - 1;
  while (last >= 0 && allHours[last].wave.height == null && allHours[last].swell1.height == null) last--;
  const hours = allHours.slice(0, last + 1);
  const hourDates = new Set(hours.map((h) => h.time.slice(0, 10)));

  const wd = weather.daily;
  const days: DayInfo[] = (wd?.time ?? []).flatMap((date, i) =>
    hourDates.has(date)
      ? [{ date, sunrise: str(wd, "sunrise", i), sunset: str(wd, "sunset", i), uvMax: num(wd, "uv_index_max", i) }]
      : [],
  );

  return {
    spotId: spot.id,
    hours,
    days,
    fetchedAt,
    tideAvailable: hours.some((h) => h.seaLevel != null),
    source: "open-meteo",
  };
}

export async function fetchForecast(spot: Spot, signal?: AbortSignal): Promise<Forecast> {
  const [marine, weather] = await Promise.all([fetchMarine(spot, signal), fetchWeather(spot, signal)]);
  return mergeForecast(spot, marine, weather, Date.now());
}
