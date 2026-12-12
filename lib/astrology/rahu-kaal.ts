// Ported from owner-provided OpenWidgets source.
import { solarDayCovering } from "./sunrise-sunset";
const RAHU_KAAL_SEGMENT: number[] = [7, 1, 6, 4, 5, 3, 2];
export function rahuKaalOn(date: Date, latitude: number, longitude: number): { start: Date; end: Date } | null {
  const solarDay = solarDayCovering(date, latitude, longitude);
  if (!solarDay) return null;
  const { sunrise, sunset } = solarDay;
  const segmentMs = (sunset.getTime() - sunrise.getTime()) / 8;
  const segmentIndex = RAHU_KAAL_SEGMENT[sunrise.getUTCDay()];
  const start = sunrise.getTime() + segmentIndex * segmentMs;
  const end = start + segmentMs;
  return { start: new Date(start), end: new Date(end) };
}
