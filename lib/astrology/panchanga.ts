// OpenWidgets Panchanga formulas, reused with owner permission.
function normalizeDegrees(deg: number): number {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}
const TITHI_NAMES = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami",
  "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
] as const;
export interface Tithi {
  index: number;
  number: number;
  name: string;
  paksha: "Shukla" | "Krishna";
}
export function tithiOf(moonLongitude: number, sunLongitude: number): Tithi {
  const diff = normalizeDegrees(moonLongitude - sunLongitude);
  const index = Math.floor(diff / 12);
  const paksha: "Shukla" | "Krishna" = index < 15 ? "Shukla" : "Krishna";
  const number = (index % 15) + 1;
  const name = number === 15 ? (paksha === "Shukla" ? "Purnima" : "Amavasya") : TITHI_NAMES[number - 1];
  return { index, number, name, paksha };
}
const YOGA_NAMES = [
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda",
  "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva",
  "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti",
] as const;
export interface Yoga { index: number; name: string; }
export function yogaOf(moonLongitude: number, sunLongitude: number): Yoga {
  const sum = normalizeDegrees(moonLongitude + sunLongitude);
  const index = Math.floor(sum / (360 / 27));
  return { index, name: YOGA_NAMES[index] };
}
const MOVABLE_KARANAS = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"] as const;
export interface Karana { index: number; name: string; }
export function karanaOf(moonLongitude: number, sunLongitude: number): Karana {
  const diff = normalizeDegrees(moonLongitude - sunLongitude);
  const index = Math.floor(diff / 6);
  let name: string;
  if (index === 0) name = "Kimstughna";
  else if (index === 57) name = "Shakuni";
  else if (index === 58) name = "Chatushpada";
  else if (index === 59) name = "Naga";
  else name = MOVABLE_KARANAS[(index - 1) % 7];
  return { index, name };
}
const VARA_NAMES = ["Ravivara", "Somavara", "Mangalavara", "Budhavara", "Guruvara", "Shukravara", "Shanivara"] as const;
export function varaOf(date: Date): string {
  return VARA_NAMES[date.getUTCDay()];
}
