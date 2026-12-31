import { withBasePath } from "./basePath";
import type {
  HoroscopeEdition,
  HoroscopeEditionsResponse,
  HoroscopeOffairResponse,
} from "./types";

export const HOROSCOPE_EDITIONS_PATH = "/api/v1/horoscope/editions.json";
export const HOROSCOPE_OFFAIR_PATH = "/api/v1/horoscope/offair.json";

export function horoscopeEditionsUrl(): string {
  return withBasePath(HOROSCOPE_EDITIONS_PATH);
}

export function horoscopeOffairUrl(): string {
  return withBasePath(HOROSCOPE_OFFAIR_PATH);
}

export function parseHoroscopeEditions(body: unknown): HoroscopeEdition[] {
  if (Array.isArray(body)) {
    return body as HoroscopeEdition[];
  }
  if (body && typeof body === "object" && "editions" in body) {
    const payload = body as HoroscopeEditionsResponse;
    if (Array.isArray(payload.editions)) {
      return payload.editions;
    }
  }
  throw new Error("Unexpected horoscope API response");
}

export function parseHoroscopeOffair(body: unknown): string[] {
  if (Array.isArray(body)) {
    return body.filter((item): item is string => typeof item === "string");
  }
  if (body && typeof body === "object" && "dates" in body) {
    const payload = body as HoroscopeOffairResponse;
    if (Array.isArray(payload.dates)) {
      return payload.dates.filter((item): item is string => typeof item === "string");
    }
  }
  return [];
}
