const R = 6_371_000; // Earth mean radius, metres
const rad = (d: number) => (d * Math.PI) / 180;
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dPhi = rad(lat2 - lat1), dLam = rad(lon2 - lon1);
  const a = Math.sin(dPhi / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLam / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
// Decision policy: high-confidence accept only if distance + accuracy fits inside the radius.
export type LocationDecision = "ACCEPT" | "REJECT" | "AMBIGUOUS" | "POOR_ACCURACY";
export function decideLocation(distance: number, accuracy: number, radius: number, minAccuracy: number): LocationDecision {
  if (accuracy > minAccuracy) return "POOR_ACCURACY";
  if (distance + accuracy <= radius) return "ACCEPT";
  if (distance - accuracy > radius) return "REJECT";
  return "AMBIGUOUS";
}
