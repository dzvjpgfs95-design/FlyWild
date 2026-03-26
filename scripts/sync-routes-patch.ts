#!/usr/bin/env tsx
/**
 * sync-routes-patch.ts
 *
 * Merge-only sync — fetches routes for a specific subset of airports and
 * merges them into the existing src/data/airports.ts + src/data/routes.ts
 * WITHOUT overwriting data already collected.
 *
 * Usage:
 *   npx tsx scripts/sync-routes-patch.ts              # uses default list
 *   npx tsx scripts/sync-routes-patch.ts MCO TPA ORD  # custom list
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
const DELAY_MS = 2500; // slower to avoid rate limiting

/** Airports to patch — override with command-line args. */
const TARGET_AIRPORTS = process.argv.slice(2).length
  ? process.argv.slice(2).map((s) => s.toUpperCase())
  : ['MCO', 'RSW', 'PHL', 'ORD', 'MDW', 'TPA', 'SJU'];

// ── API client ────────────────────────────────────────────────────────────────

async function fetchRoutes(airportCode: string): Promise<AeroRouteItem[]> {
  const url = `https://aerodatabox.p.rapidapi.com/airports/iata/${airportCode}/stats/routes/daily`;
  const res = await fetch(url, {
    headers: {
      'X-RapidAPI-Key': API_KEY,
      'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com',
    },
  });

  if (res.status === 404) {
    console.warn(`  ⚠ 404 — ${airportCode} not found in AeroDataBox, skipping`);
    return [];
  }
  if (res.status === 429) {
    console.error(`  ✗ Rate limited (429) for ${airportCode}. Waiting 15 seconds…`);
    await sleep(15_000);
    return [];
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status} for ${airportCode}: ${body.slice(0, 200)}`);
  }

  const raw = await res.json() as unknown;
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
  return getAirlines(item).some((a) => a.iata === FRONTIER_IATA || a.icao === 'FFT');
}

function getAvgDaily(item: AeroRouteItem): number {
  if (item.averageDailyFlights != null) return item.averageDailyFlights;
  if (item.avgDailyFlights != null) return item.avgDailyFlights;
  if (item.countDepartures != null) return item.countDepartures / 7;
  if (item.count != null) return item.count / 7;
  return 1;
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
  const regionOrder = ['east', 'south', 'midwest', 'mountain', 'west', 'caribbean', 'international'];
  const sorted = [...airports].sort((a, b) => {
    const ra = regionOrder.indexOf(a.region);
    const rb = regionOrder.indexOf(b.region);
    return ra !== rb ? ra - rb : a.code.localeCompare(b.code);
  });
  const lines = sorted.map((a) =>
    `  { code: '${a.code}', name: '${esc(a.name)}', city: '${esc(a.city)}', state: '${esc(a.state)}', lat: ${a.lat.toFixed(4)}, lng: ${a.lng.toFixed(4)}, region: '${a.region}' },`
  );
  return `import { Airport } from '../types';

// Auto-generated by scripts/sync-routes-patch.ts — ${new Date().toISOString()}
export const airports: Airport[] = [
${lines.join('\n')}
];
`;
}

function genRoutesTs(routes: RouteRecord[], airports: AirportRecord[]): string {
  const airportMap = new Map(airports.map((a) => [a.code, a]));
  const byOrigin = new Map<string, RouteRecord[]>();
  for (const r of routes) {
    if (!byOrigin.has(r.origin)) byOrigin.set(r.origin, []);
    byOrigin.get(r.origin)!.push(r);
  }
  const lines: string[] = [];
  for (const origin of [...byOrigin.keys()].sort()) {
    const originAirport = airportMap.get(origin);
    lines.push(`  // ── ${origin}${originAirport ? ` — ${originAirport.city}` : ''}`);
    for (const r of byOrigin.get(origin)!.sort((a, b) => a.destination.localeCompare(b.destination))) {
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

// Auto-generated by scripts/sync-routes-patch.ts — ${new Date().toISOString()}
export const routes: Route[] = [
${lines.join('\n')}];
`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🛫  FlyWild Route Sync (Patch — merge missing airports)');
  console.log(`   API key: ${API_KEY.slice(0, 8)}…`);
  console.log(`   Target airports: ${TARGET_AIRPORTS.join(', ')}\n`);

  // Load existing data
  const { airports: existingAirports } = await import('../src/data/airports.js');
  const { routes: existingRoutes } = await import('../src/data/routes.js');

  console.log(`📂  Loaded existing data: ${existingAirports.length} airports, ${existingRoutes.length} routes`);

  // Seed maps from existing data
  const airportMap = new Map<string, AirportRecord>(
    existingAirports.map((a) => [a.code, { ...a }])
  );
  const routeSet = new Set<string>(
    existingRoutes.map((r) => `${r.origin}-${r.destination}`)
  );
  const routes: RouteRecord[] = [...existingRoutes];

  // Pre-seed target airports from AIRPORT_META if not already loaded
  for (const code of TARGET_AIRPORTS) {
    if (!airportMap.has(code)) {
      const meta = AIRPORT_META[code];
      if (meta) {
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
  }

  let newAirports = 0;
  let newRoutes = 0;

  for (let i = 0; i < TARGET_AIRPORTS.length; i++) {
    const origin = TARGET_AIRPORTS[i];
    process.stdout.write(`[${i + 1}/${TARGET_AIRPORTS.length}] ${origin} … `);

    let items: AeroRouteItem[];
    try {
      items = await fetchRoutes(origin);
    } catch (err) {
      console.log(`✗ ${(err as Error).message.slice(0, 80)}`);
      await sleep(DELAY_MS);
      continue;
    }

    const f9Items = items.filter(isFrontier);
    console.log(`${f9Items.length} F9 routes`);

    for (const item of f9Items) {
      const destApi = getDestinationAirport(item);
      const destCode = destApi?.iata;
      if (!destCode) continue;

      if (!airportMap.has(destCode)) {
        const record = buildAirportRecord(destCode, destApi);
        if (record) {
          airportMap.set(destCode, record);
          newAirports++;
        }
      }

      const avg = getAvgDaily(item);
      const daysOfWeek = avgToDoW(avg);

      const fwdKey = `${origin}-${destCode}`;
      if (!routeSet.has(fwdKey) && airportMap.has(destCode)) {
        routeSet.add(fwdKey);
        routes.push({ origin, destination: destCode, daysOfWeek, seasonal: false, estimatedDuration: 120 });
        newRoutes++;
      }
      const revKey = `${destCode}-${origin}`;
      if (!routeSet.has(revKey) && airportMap.has(destCode)) {
        routeSet.add(revKey);
        routes.push({ origin: destCode, destination: origin, daysOfWeek, seasonal: false, estimatedDuration: 120 });
        newRoutes++;
      }
    }

    if (i < TARGET_AIRPORTS.length - 1) await sleep(DELAY_MS);
  }

  // Fetch coords for airports that are missing them
  const needCoords = [...airportMap.values()].filter((a) => a.lat === 0).map((a) => a.code);
  if (needCoords.length > 0) {
    console.log(`\n📍 Fetching coordinates for ${needCoords.length} airports…`);
    for (const code of needCoords) {
      await sleep(DELAY_MS);
      try {
        const url = `https://aerodatabox.p.rapidapi.com/airports/iata/${code}`;
        const res = await fetch(url, {
          headers: { 'X-RapidAPI-Key': API_KEY, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com' },
        });
        if (res.ok) {
          const data = await res.json() as { municipalityName?: string; name?: string; location?: { lat: number; lon: number } };
          if (data.location) {
            const a = airportMap.get(code)!;
            a.lat = data.location.lat;
            a.lng = data.location.lon;
            a.city = data.municipalityName ?? a.city;
            if (!AIRPORT_META[code]?.name && data.name) a.name = data.name;
            console.log(`  ✓ ${code}: ${a.city} (${a.lat.toFixed(4)}, ${a.lng.toFixed(4)})`);
          }
        }
      } catch {/* ignore */}
    }
  }

  // Recalculate durations only for routes with placeholder value
  let durationsUpdated = 0;
  for (const route of routes) {
    if (route.estimatedDuration !== 120) continue;
    const orig = airportMap.get(route.origin);
    const dest = airportMap.get(route.destination);
    if (orig && dest && orig.lat !== 0 && dest.lat !== 0) {
      route.estimatedDuration = estimateDuration(haversineDistance(orig.lat, orig.lng, dest.lat, dest.lng));
      durationsUpdated++;
    }
  }

  const finalAirports = [...airportMap.values()].filter((a) => a.lat !== 0);
  const validCodes = new Set(finalAirports.map((a) => a.code));
  const finalRoutes = routes.filter((r) => validCodes.has(r.origin) && validCodes.has(r.destination));

  console.log(`\n✅  Summary:`);
  console.log(`   New airports added: ${newAirports}`);
  console.log(`   New routes added:   ${newRoutes}`);
  console.log(`   Durations updated:  ${durationsUpdated}`);
  console.log(`   Total airports:     ${finalAirports.length}`);
  console.log(`   Total routes:       ${finalRoutes.length}`);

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
