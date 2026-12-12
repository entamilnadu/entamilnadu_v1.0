// City-center coordinates reused from OpenWidgets with owner permission.
export interface CityLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}
export const COMMON_CITIES: CityLocation[] = [
  { id: "chennai", name: "Chennai", latitude: 13.0827, longitude: 80.2707, timezone: "Asia/Kolkata" },
  { id: "coimbatore", name: "Coimbatore", latitude: 11.0168, longitude: 76.9558, timezone: "Asia/Kolkata" },
  { id: "madurai", name: "Madurai", latitude: 9.9252, longitude: 78.1198, timezone: "Asia/Kolkata" },
  { id: "bengaluru", name: "Bengaluru", latitude: 12.9716, longitude: 77.5946, timezone: "Asia/Kolkata" },
  { id: "hosur", name: "Hosur", latitude: 12.7409, longitude: 77.8253, timezone: "Asia/Kolkata" },
  { id: "salem", name: "Salem", latitude: 11.6643, longitude: 78.1460, timezone: "Asia/Kolkata" },
  { id: "tiruchirappalli", name: "Tiruchirappalli", latitude: 10.7905, longitude: 78.7047, timezone: "Asia/Kolkata" },
  { id: "thanjavur", name: "Thanjavur", latitude: 10.7870, longitude: 79.1378, timezone: "Asia/Kolkata" },
  { id: "tirunelveli", name: "Tirunelveli", latitude: 8.7139, longitude: 77.7567, timezone: "Asia/Kolkata" },
  { id: "hyderabad", name: "Hyderabad", latitude: 17.3850, longitude: 78.4867, timezone: "Asia/Kolkata" },
  { id: "mumbai", name: "Mumbai", latitude: 19.0760, longitude: 72.8777, timezone: "Asia/Kolkata" },
  { id: "delhi", name: "Delhi", latitude: 28.7041, longitude: 77.1025, timezone: "Asia/Kolkata" },
  { id: "kolkata", name: "Kolkata", latitude: 22.5726, longitude: 88.3639, timezone: "Asia/Kolkata" }
];
export function findCity(idOrName: string): CityLocation | null {
  const needle = idOrName.trim().toLowerCase();
  return COMMON_CITIES.find((c) => c.id === needle || c.name.toLowerCase() === needle) ?? null;
}
export const DEFAULT_CITY = COMMON_CITIES[0];
