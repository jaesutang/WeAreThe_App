export interface LatLngPoint {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in kilometres. */
export function distanceKm(a: LatLngPoint, b: LatLngPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export const ZERO_PACE = "0'00\"";

/**
 * Pace in the web app's format, e.g. 5'30" (minutes per km).
 * Paces slower than 60 min/km are treated as standing still.
 */
export function formatPace(minutesPerKm: number): string {
  if (!Number.isFinite(minutesPerKm) || minutesPerKm <= 0 || minutesPerKm > 60) {
    return ZERO_PACE;
  }
  let min = Math.floor(minutesPerKm);
  let sec = Math.round((minutesPerKm - min) * 60);
  if (sec === 60) {
    min += 1;
    sec = 0;
  }
  return `${min}'${sec.toString().padStart(2, '0')}"`;
}

/** Pace for a distance covered in a time. */
export function paceFor(distanceKm: number, seconds: number): string {
  if (distanceKm <= 0 || seconds <= 0) return ZERO_PACE;
  return formatPace(seconds / 60 / distanceKm);
}

/** 754 → "12:34", 3723 → "1:02:03" */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = m.toString().padStart(2, '0');
  const ss = sec.toString().padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
