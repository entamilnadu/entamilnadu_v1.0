// Ported from owner-provided OpenWidgets source.
import * as Astronomy from "astronomy-engine";
export function sunEvent(date: Date, latitude: number, longitude: number, direction: 1 | -1, searchDays: number): Date | null {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const result = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, direction, date, searchDays);
  return result ? result.date : null;
}
export function solarDayCovering(date: Date, latitude: number, longitude: number): { sunrise: Date; sunset: Date; nextSunrise: Date } | null {
  const sunrise = sunEvent(date, latitude, longitude, 1, -2);
  if (!sunrise) return null;
  const sunset = sunEvent(sunrise, latitude, longitude, -1, 2);
  if (!sunset) return null;
  const nextSunrise = sunEvent(sunset, latitude, longitude, 1, 2);
  if (!nextSunrise) return null;
  return { sunrise, sunset, nextSunrise };
}
