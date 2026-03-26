#!/usr/bin/env tsx
/**
 * sync-routes-simple.ts
 *
 * Fetches Frontier Airlines route data from AeroDataBox for the top 20 hubs
 * and regenerates src/data/airports.ts + src/data/routes.ts.
 *
 * Usage: npx tsx scripts/sync-routes-simple.ts
 */

import { writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import {
  AIRPORT_META,
  AeroRouteItem,
  AeroAirport,
  AeroAirline,
  AirportRecord,
  RouteRecord,
  haversineDistance,
  estimateDuration,
  avgToDoW,
  esc,
  sleep,
} from './sync-utils.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC_DATA = resolve(__dirname, '../src/data');

// ── Config ────────────────────────────────────────────────────────────────────

const API_KEY = process.env.AERODATABOX_API_KEY ?? '1fecd070b7mshcafdf2c944cbb74p1aa434jsn25e9388b8f82';
const FRONTIER_IATA = 'F9';
const DELAY_MS = 600; // ms between API calls

/** Top 20 Frontier hubs – covers ~80% of all F9 routes. */
const HUB_AIRPORTS = [
  'DEN', // Main hub – 80+ routes
  'MCO', // Orlando
  'ATL', // Atlanta
  'LAS', // Las Vegas
  'PHX', // Phoenix
  'RSW', // Fort Myers
  'MIA', // Miami
  'EWR', // New York/Newark
  'PHL', // Philadelphia
  'CLE', // Cleveland
  'ORD', // Chicago O'Hare
  'MDW', // Chicago Midway
  'FLL', // Fort Lauderdale
  'TPA', // Tampa
  'CVG', // Cincinnati
  'DFW', // Dallas/Fort Worth
  'SJU', // San Juan
  'DTW', // Detroit
  'MSP', // Minneapolis
  'BOS', // Boston
];

// ── API client ────────────────────────────────────────────────────────────────

async function fetchRoutes(airportCode: string): Promise<AeroRouteItem[]> {
  const url = `https://aerodatabox.p.rapidapi.com/airports/iata/${airportCode}/stats/routes/daily`;
  const res = await fetch(url, {
    headers: {
      'X-RapidAPI-Key': API_KEY,
      'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com',
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status} for ${airportCode}: ${body.slice(0, 200)}`);
  }

  const raw = await res.json() as unknown;

  // Log first call's structure for debugging
  if (airportCode === HUB_AIRPORTS[0]) {
    console.log(`  [DEBUG] Sample response shape (${airportCode}):`, JSON.stringify(raw, null, 2).slice(0, 800));
  }

  // Normalise: the endpoint may return an array directly or { routes: [...] }
  if (Array.isArray(raw)) return raw as AeroRouteItem[];
  if (raw && typeof raw === 'object' && 'routes' in raw) return (raw as { routes: AeroRouteItem[] }).routes;
  if (raw && typeof raw === 'object' && 'data' in raw) return (raw as { data: AeroRouteItem[] }).data;
  return [];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getDestinationAirport(item: AeroRouteItem): AeroAirport | null {
  return item.airport ?? item.destination ?? null;
}

function getAirlines(item: AeroRouteItem): AeroAirline[] {
  if (item.operators?.length) return item.operators;
  if (item.airline) return [item.airline];
  if (item.airlines?.length) return item.airlines;
  if (item.carrier) return [item.carrier];
  if (item.carriers?.length) return item.carriers;
  return [];
}

function isFrontier(item: AeroRouteItem): boolean {
  return getAirlines(item).some(
    (a) => a.iata === FRONTIER_IATA || a.icao === 'FFT'
  );
}

function getAvgDaily(item: AeroRouteItem): number {
  if (item.averageDailyFlights != null) return item.averageDailyFlights;
  if (item.avgDailyFlights != null) return item.avgDailyFlights;
  if (item.countDepartures != null) return item.countDepartures / 7;
  if (item.count != null) return item.count / 7;
  return 1; // assume daily if no data
}

function buildAirportRecord(iata: string, apiAirport: AeroAirport | null): AirportRecord | null {
  const meta = AIRPORT_META[iata];
  const lat = apiAirport?.location?.lat ?? null;
  const lng = apiAirport?.location?.lon ?? null;

  if (!lat || !lng) {
    console.warn(`  ⚠ No coordinates for ${iata}, skipping`);
    return null;
  }

  const city = apiAirport?.municipalityName ?? apiAirport?.shortName ?? iata;
  const name = meta?.name ?? apiAirport?.name ?? `${city} Airport`;
  const state = meta?.state ?? (apiAirport?.countryCode ?? 'Unknown');
  const region = meta?.region ?? inferRegion(lat, lng);

  return { code: iata, name, city, state, lat, lng, region };
}

function inferRegion(lat: number, lng: number): AirportRecord['region'] {
  if (lat < 25 && lng < -60) return 'caribbean';
  if (lat < 18 || lng < -90) return 'international';
  if (lng > -100 && lat < 38) return 'east';
  if (lng > -100 && lat >= 38) return 'midwest';
  if (lng < -104 && lat < 45) return 'mountain';
  return 'west';
}

// ── Code generators ───────────────────────────────────────────────────────────

function genAirportsTs(airports: AirportRecord[]): string {
  const sorted = [...airports].sort((a, b) => {
    const regionOrder = ['east', 'south', 'midwest', 'mountain', 'west', 'caribbean', 'international'];
    const ra = regionOrder.indexOf(a.region);
    const rb = regionOrder.indexOf(b.region);
    if (ra !== rb) return ra - rb;
    return a.code.localeCompare(b.code);
  });

  const lines = sorted.map((a) =>
    `  { code: '${a.code}', name: '${esc(a.name)}', city: '${esc(a.city)}', state: '${esc(a.state)}', lat: ${a.lat.toFixed(4)}, lng: ${a.lng.toFixed(4)}, region: '${a.region}' },`
  );

  return `import { Airport } from '../types';

// Auto-generated by scripts/sync-routes-simple.ts — ${new Date().toISOString()}
export const airports: Airport[] = [
${lines.join('\n')}
];
`;
}

function genRoutesTs(routes: RouteRecord[], airports: AirportRecord[]): string {
  const airportMap = new Map(airports.map((a) => [a.code, a]));

  // Group by origin, sort by origin code then destination
  const byOrigin = new Map<string, RouteRecord[]>();
  for (const r of routes) {
    if (!byOrigin.has(r.origin)) byOrigin.set(r.origin, []);
    byOrigin.get(r.origin)!.push(r);
  }

  const lines: string[] = [];
  const sortedOrigins = [...byOrigin.keys()].sort();

  for (const origin of sortedOrigins) {
    const originAirport = airportMap.get(origin);
    lines.push(`  // ── ${origin}${originAirport ? ` — ${originAirport.city}` : ''}`);
    const dests = byOrigin.get(origin)!.sort((a, b) => a.destination.localeCompare(b.destination));
    for (const r of dests) {
      const dow = JSON.stringify(r.daysOfWeek);
      if (r.seasonal && r.seasonStart && r.seasonEnd) {
        lines.push(`  { origin: '${r.origin}', destination: '${r.destination}', daysOfWeek: ${dow}, seasonal: true, seasonStart: '${r.seasonStart}', seasonEnd: '${r.seasonEnd}', estimatedDuration: ${r.estimatedDuration} },`);
      } else {
        lines.push(`  { origin: '${r.origin}', destination: '${r.destination}', daysOfWeek: ${dow}, seasonal: false, estimatedDuration: ${r.estimatedDuration} },`);
      }
    }
    lines.push('');
  }

  return `import { Route } from '../types';

// Auto-generated by scripts/sync-routes-simple.ts — ${new Date().toISOString()}
export const routes: Route[] = [
${lines.join('\n')}];
`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🛫  FlyWild Route Sync (Simple — top 20 hubs)');
  console.log(`   API key: ${API_KEY.slice(0, 8)}...`);
  console.log(`   Airports: ${HUB_AIRPORTS.join(', ')}\n`);

  const airportMap = new Map<string, AirportRecord>();
  const routeSet = new Set<string>(); // "ORIGIN-DEST" dedup key
  const routes: RouteRecord[] = [];

  // Seed origin airports from our static meta (with placeholder coords)
  // Real coords come from API responses
  for (const code of HUB_AIRPORTS) {
    const meta = AIRPORT_META[code];
    if (meta) {
      // Will be overwritten with real coords when we parse the API response
      airportMap.set(code, {
        code,
        name: meta.name ?? `${code} Airport`,
        city: code,
        state: meta.state,
        lat: 0,
        lng: 0,
        region: meta.region,
      });
    }
  }

  for (let i = 0; i < HUB_AIRPORTS.length; i++) {
    const origin = HUB_AIRPORTS[i];
    console.log(`[${i + 1}/${HUB_AIRPORTS.length}] Fetching routes from ${origin}…`);

    let items: AeroRouteItem[];
    try {
      items = await fetchRoutes(origin);
    } catch (err) {
      console.error(`  ✗ Failed: ${(err as Error).message}`);
      await sleep(DELAY_MS);
      continue;
    }

    console.log(`  API returned ${items.length} route items`);

    // Filter for Frontier routes only
    const f9Items = items.filter(isFrontier);
    console.log(`  Frontier (F9) routes: ${f9Items.length}`);

    for (const item of f9Items) {
      const destApi = getDestinationAirport(item);
      const destCode = destApi?.iata;
      if (!destCode) continue;

      // Build/update destination airport record
      if (!airportMap.has(destCode)) {
        const record = buildAirportRecord(destCode, destApi);
        if (record) airportMap.set(destCode, record);
      }

      // Update origin airport with real coordinates if we got them from this call
      // (The stats endpoint returns info about the hub airport itself sometimes)
      if (!airportMap.get(origin)?.lat && destApi) {
        // Coords are for destination, not origin – skip for origin update
      }

      const avg = getAvgDaily(item);
      const daysOfWeek = avgToDoW(avg);

      // Origin → Destination
      const fwdKey = `${origin}-${destCode}`;
      if (!routeSet.has(fwdKey) && airportMap.has(destCode)) {
        routeSet.add(fwdKey);
        const destRecord = airportMap.get(destCode)!;
        const originRecord = airportMap.get(origin);
        const dist = originRecord && originRecord.lat !== 0
          ? haversineDistance(originRecord.lat, originRecord.lng, destRecord.lat, destRecord.lng)
          : 0;
        routes.push({
          origin,
          destination: destCode,
          daysOfWeek,
          seasonal: false,
          estimatedDuration: dist > 0 ? estimateDuration(dist) : 120,
        });
      }

      // Destination → Origin (return leg — same frequency)
      const revKey = `${destCode}-${origin}`;
      if (!routeSet.has(revKey) && airportMap.has(destCode)) {
        routeSet.add(revKey);
        const destRecord = airportMap.get(destCode)!;
        const originRecord = airportMap.get(origin);
        const dist = originRecord && originRecord.lat !== 0
          ? haversineDistance(originRecord.lat, originRecord.lng, destRecord.lat, destRecord.lng)
          : 0;
        routes.push({
          origin: destCode,
          destination: origin,
          daysOfWeek,
          seasonal: false,
          estimatedDuration: dist > 0 ? estimateDuration(dist) : 120,
        });
      }
    }

    if (i < HUB_AIRPORTS.length - 1) await sleep(DELAY_MS);
  }

  // Now enrich origin airports that have lat=0 from the AeroDataBox airport info endpoint
  const missingCoords = HUB_AIRPORTS.filter((c) => {
    const r = airportMap.get(c);
    return !r || r.lat === 0;
  });

  if (missingCoords.length > 0) {
    console.log(`\n📍 Fetching coordinates for ${missingCoords.length} origin airports with missing coords…`);
    for (const code of missingCoords) {
      try {
        await sleep(DELAY_MS);
        const url = `https://aerodatabox.p.rapidapi.com/airports/iata/${code}`;
        const res = await fetch(url, {
          headers: {
            'X-RapidAPI-Key': API_KEY,
            'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com',
          },
        });
        if (res.ok) {
          const data = await res.json() as { iata?: string; municipalityName?: string; name?: string; location?: { lat: number; lon: number } };
          if (data.location) {
            const existing = airportMap.get(code);
            if (existing) {
              existing.lat = data.location.lat;
              existing.lng = data.location.lon;
              existing.city = data.municipalityName ?? existing.city;
              if (!AIRPORT_META[code]?.name && data.name) existing.name = data.name;
              console.log(`  ✓ ${code}: ${existing.city} (${existing.lat.toFixed(4)}, ${existing.lng.toFixed(4)})`);
            }
          }
        }
      } catch (err) {
        console.warn(`  ⚠ Could not fetch coords for ${code}: ${(err as Error).message}`);
      }
    }
  }

  // Recalculate durations now that we have coords for all airports
  for (const route of routes) {
    const orig = airportMap.get(route.origin);
    const dest = airportMap.get(route.destination);
    if (orig && dest && orig.lat !== 0 && dest.lat !== 0) {
      const dist = haversineDistance(orig.lat, orig.lng, dest.lat, dest.lng);
      route.estimatedDuration = estimateDuration(dist);
    }
  }

  // Filter out airports with no coords (couldn't be resolved)
  const finalAirports = [...airportMap.values()].filter((a) => a.lat !== 0 && a.lng !== 0);
  const validCodes = new Set(finalAirports.map((a) => a.code));
  const finalRoutes = routes.filter((r) => validCodes.has(r.origin) && validCodes.has(r.destination));

  console.log(`\n✅  Summary:`);
  console.log(`   Airports: ${finalAirports.length}`);
  console.log(`   Routes:   ${finalRoutes.length}`);

  // Write output files
  mkdirSync(SRC_DATA, { recursive: true });
  writeFileSync(resolve(SRC_DATA, 'airports.ts'), genAirportsTs(finalAirports), 'utf8');
  writeFileSync(resolve(SRC_DATA, 'routes.ts'), genRoutesTs(finalRoutes, finalAirports), 'utf8');

  console.log(`\n📁  Written:`);
  console.log(`   src/data/airports.ts  (${finalAirports.length} airports)`);
  console.log(`   src/data/routes.ts    (${finalRoutes.length} routes)`);
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
