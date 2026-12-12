// Ported from owner-provided OpenWidgets source.
import { solarDayCovering } from "./sunrise-sunset";
const YAMAGANDAM_SEGMENT: number[] = [4, 3, 2, 1, 0, 6, 5];
const GULIKA_SEGMENT: number[] = [6, 5, 4, 3, 2, 1, 0];
function segmentWindow(date: Date, latitude: number, longitude: number, segmentTable: number[]): { start: Date; end: Date } | null {
  const solarDay = solarDayCovering(date, latitude, longitude);
  if (!solarDay) return null;
  const { sunrise, sunset } = solarDay;
  const segmentMs = (sunset.getTime() - sunrise.getTime()) / 8;
  const segmentIndex = segmentTable[sunrise.getUTCDay()];
  const start = sunrise.getTime() + segmentIndex * segmentMs;
  return { start: new Date(start), end: new Date(start + segmentMs) };
}
export function yamagandamOn(date: Date, latitude: number, longitude: number): { start: Date; end: Date } | null {
  return segmentWindow(date, latitude, longitude, YAMAGANDAM_SEGMENT);
}
export function gulikaKalamOn(date: Date, latitude: number, longitude: number): { start: Date; end: Date } | null {
  return segmentWindow(date, latitude, longitude, GULIKA_SEGMENT);
}
