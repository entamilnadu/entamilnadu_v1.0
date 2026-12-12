// Reused from OpenWidgets with owner permission.
export const TAMIL_MONTHS_TA = [
  "சித்திரை", "வைகாசி", "ஆனி", "ஆடி", "ஆவணி", "புரட்டாசி",
  "ஐப்பசி", "கார்த்திகை", "மார்கழி", "தை", "மாசி", "பங்குனி"
] as const;
export const TAMIL_MONTHS_EN = [
  "Chithirai", "Vaikasi", "Aani", "Aadi", "Aavani", "Purattasi",
  "Aippasi", "Karthigai", "Margazhi", "Thai", "Maasi", "Panguni"
] as const;
export const TAMIL_WEEKDAYS_TA = [
  "ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"
] as const;
export const TAMIL_WEEKDAYS_EN = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
] as const;
export function tamilMonthName(rashiIndex: number, language: "ta" | "en" = "ta"): string {
  return language === "ta" ? TAMIL_MONTHS_TA[rashiIndex] : TAMIL_MONTHS_EN[rashiIndex];
}
export function tamilWeekdayName(utcDay: number, language: "ta" | "en" = "ta"): string {
  return language === "ta" ? TAMIL_WEEKDAYS_TA[utcDay] : TAMIL_WEEKDAYS_EN[utcDay];
}
