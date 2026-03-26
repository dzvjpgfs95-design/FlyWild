import { Airport } from '../types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Computes a great-circle arc between two [lng, lat] points.
 * Returns an array of [lng, lat] intermediate points suitable for GeoJSON LineString.
 */
export function greatCircleArc(
  start: [number, number],
  end: [number, number],
  steps = 64
): [number, number][] {
  const [lng1, lat1] = start;
  const [lng2, lat2] = end;

  const φ1 = lat1 * DEG_TO_RAD;
  const λ1 = lng1 * DEG_TO_RAD;
  const φ2 = lat2 * DEG_TO_RAD;
  const λ2 = lng2 * DEG_TO_RAD;

  // Angular distance
  const dφ = φ2 - φ1;
  const dλ = λ2 - λ1;
  const a =
    Math.sin(dφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  const d = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  if (d < 0.0001) return [start, end];

  const points: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);

    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);

    const φ = Math.atan2(z, Math.sqrt(x ** 2 + y ** 2));
    const λ = Math.atan2(y, x);

    points.push([λ * RAD_TO_DEG, φ * RAD_TO_DEG]);
  }

  return points;
}

/**
 * Haversine distance between two lat/lng points in miles.
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3958.8; // Earth radius in miles
  const φ1 = lat1 * DEG_TO_RAD;
  const φ2 = lat2 * DEG_TO_RAD;
  const dφ = (lat2 - lat1) * DEG_TO_RAD;
  const dλ = (lng2 - lng1) * DEG_TO_RAD;

  const a =
    Math.sin(dφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;

  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Finds the nearest Frontier airport to a given user location.
 */
export function findNearestAirport(
  userLat: number,
  userLng: number,
  airports: Airport[]
): Airport {
  let nearest = airports[0];
  let minDist = Infinity;

  for (const airport of airports) {
    const dist = haversineDistance(userLat, userLng, airport.lat, airport.lng);
    if (dist < minDist) {
      minDist = dist;
      nearest = airport;
    }
  }

  return nearest;
}
