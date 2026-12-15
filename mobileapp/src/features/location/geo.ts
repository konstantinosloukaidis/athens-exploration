import type { Coordinates } from '../../models/location';

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Calculates great-circle distance in meters between two WGS84 coordinates. */
export function haversineDistanceMeters(from: Coordinates, to: Coordinates): number {
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/** Calculates initial compass bearing in degrees [0, 360) from `from` to `to`. */
export function calculateBearingDegrees(from: Coordinates, to: Coordinates): number {
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);

  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);

  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

/** Returns true when `from` is within `radiusMeters` of `to`. */
export function isWithinRadius(from: Coordinates, to: Coordinates, radiusMeters: number): boolean {
  if (radiusMeters < 0) return false;
  return haversineDistanceMeters(from, to) <= radiusMeters;
}

/** Formats a distance in meters for compact UI display (e.g. "42 m" or "1.3 km"). */
export function formatDistance(meters: number): string {
  const safe = Math.max(0, meters);
  if (safe < 1000) return `${Math.round(safe)} m`;
  return `${(safe / 1000).toFixed(1)} km`;
}

/** Formats coordinates to a fixed number of decimal places. */
export function formatCoordinates(coords: Coordinates, decimals = 5): string {
  return `${coords.latitude.toFixed(decimals)}, ${coords.longitude.toFixed(decimals)}`;
}
