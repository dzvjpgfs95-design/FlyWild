/**
 * Shared utilities for Frontier route sync scripts.
 */

// ── Static airport metadata ───────────────────────────────────────────────────
// Used to enrich API responses with state codes and region tags.

export const AIRPORT_META: Record<string, { state: string; region: AirportRegion; name?: string }> = {
  // Florida
  RSW: { state: 'FL', region: 'east', name: 'Southwest Florida International Airport' },
  FLL: { state: 'FL', region: 'east', name: 'Fort Lauderdale–Hollywood International Airport' },
  MCO: { state: 'FL', region: 'east', name: 'Orlando International Airport' },
  MIA: { state: 'FL', region: 'east', name: 'Miami International Airport' },
  TPA: { state: 'FL', region: 'east', name: 'Tampa International Airport' },
  PIE: { state: 'FL', region: 'east', name: 'St. Pete–Clearwater International Airport' },
  JAX: { state: 'FL', region: 'east', name: 'Jacksonville International Airport' },
  PNS: { state: 'FL', region: 'south', name: 'Pensacola International Airport' },
  SRQ: { state: 'FL', region: 'east', name: 'Sarasota–Bradenton International Airport' },
  DAB: { state: 'FL', region: 'east', name: 'Daytona Beach International Airport' },
  MLB: { state: 'FL', region: 'east', name: 'Melbourne Orlando International Airport' },
  GNV: { state: 'FL', region: 'east', name: 'Gainesville Regional Airport' },
  VPS: { state: 'FL', region: 'south', name: 'Destin–Fort Walton Beach Airport' },
  // Southeast
  ATL: { state: 'GA', region: 'south', name: 'Hartsfield–Jackson Atlanta International Airport' },
  SAV: { state: 'GA', region: 'south', name: 'Savannah/Hilton Head International Airport' },
  BHM: { state: 'AL', region: 'south', name: 'Birmingham–Shuttlesworth International Airport' },
  HSV: { state: 'AL', region: 'south', name: 'Huntsville International Airport' },
  MOB: { state: 'AL', region: 'south', name: 'Mobile Regional Airport' },
  MSY: { state: 'LA', region: 'south', name: 'Louis Armstrong New Orleans International Airport' },
  LIT: { state: 'AR', region: 'south', name: 'Bill and Hillary Clinton National Airport' },
  MEM: { state: 'TN', region: 'south', name: 'Memphis International Airport' },
  BNA: { state: 'TN', region: 'south', name: 'Nashville International Airport' },
  TYS: { state: 'TN', region: 'south', name: 'McGhee Tyson Airport' },
  CHS: { state: 'SC', region: 'east', name: 'Charleston International Airport' },
  GSP: { state: 'SC', region: 'east', name: 'Greenville–Spartanburg International Airport' },
  MYR: { state: 'SC', region: 'east', name: 'Myrtle Beach International Airport' },
  CLT: { state: 'NC', region: 'east', name: 'Charlotte Douglas International Airport' },
  RDU: { state: 'NC', region: 'east', name: 'Raleigh-Durham International Airport' },
  GSO: { state: 'NC', region: 'east', name: 'Piedmont Triad International Airport' },
  AVL: { state: 'NC', region: 'east', name: 'Asheville Regional Airport' },
  // Mid-Atlantic / Northeast
  RIC: { state: 'VA', region: 'east', name: 'Richmond International Airport' },
  ORF: { state: 'VA', region: 'east', name: 'Norfolk International Airport' },
  DCA: { state: 'VA', region: 'east', name: 'Ronald Reagan Washington National Airport' },
  IAD: { state: 'VA', region: 'east', name: 'Washington Dulles International Airport' },
  BWI: { state: 'MD', region: 'east', name: 'Baltimore/Washington International Airport' },
  PHL: { state: 'PA', region: 'east', name: 'Philadelphia International Airport' },
  TTN: { state: 'NJ', region: 'east', name: 'Trenton–Mercer Airport' },
  PIT: { state: 'PA', region: 'east', name: 'Pittsburgh International Airport' },
  JFK: { state: 'NY', region: 'east', name: 'John F. Kennedy International Airport' },
  EWR: { state: 'NJ', region: 'east', name: 'Newark Liberty International Airport' },
  LGA: { state: 'NY', region: 'east', name: 'LaGuardia Airport' },
  ISP: { state: 'NY', region: 'east', name: 'Long Island MacArthur Airport' },
  BUF: { state: 'NY', region: 'east', name: 'Buffalo Niagara International Airport' },
  BDL: { state: 'CT', region: 'east', name: 'Bradley International Airport' },
  BOS: { state: 'MA', region: 'east', name: 'Boston Logan International Airport' },
  MDT: { state: 'PA', region: 'east', name: 'Harrisburg International Airport' },
  // Midwest
  ORD: { state: 'IL', region: 'midwest', name: "Chicago O'Hare International Airport" },
  MDW: { state: 'IL', region: 'midwest', name: 'Chicago Midway International Airport' },
  DTW: { state: 'MI', region: 'midwest', name: 'Detroit Metropolitan Wayne County Airport' },
  CLE: { state: 'OH', region: 'midwest', name: 'Cleveland Hopkins International Airport' },
  CMH: { state: 'OH', region: 'midwest', name: 'John Glenn Columbus International Airport' },
  CVG: { state: 'OH', region: 'midwest', name: 'Cincinnati/Northern Kentucky International Airport' },
  IND: { state: 'IN', region: 'midwest', name: 'Indianapolis International Airport' },
  SBN: { state: 'IN', region: 'midwest', name: 'South Bend International Airport' },
  MKE: { state: 'WI', region: 'midwest', name: 'Milwaukee Mitchell International Airport' },
  MSN: { state: 'WI', region: 'midwest', name: 'Dane County Regional Airport' },
  GRR: { state: 'MI', region: 'midwest', name: 'Gerald R. Ford International Airport' },
  MSP: { state: 'MN', region: 'midwest', name: 'Minneapolis–Saint Paul International Airport' },
  FAR: { state: 'ND', region: 'midwest', name: 'Hector International Airport' },
  DSM: { state: 'IA', region: 'midwest', name: 'Des Moines International Airport' },
  CID: { state: 'IA', region: 'midwest', name: 'The Eastern Iowa Airport' },
  OMA: { state: 'NE', region: 'midwest', name: 'Eppley Airfield' },
  MCI: { state: 'MO', region: 'midwest', name: 'Kansas City International Airport' },
  STL: { state: 'MO', region: 'midwest', name: 'St. Louis Lambert International Airport' },
  ICT: { state: 'KS', region: 'midwest', name: 'Wichita Dwight D. Eisenhower National Airport' },
  // South Central
  DFW: { state: 'TX', region: 'south', name: 'Dallas/Fort Worth International Airport' },
  DAL: { state: 'TX', region: 'south', name: 'Dallas Love Field' },
  HOU: { state: 'TX', region: 'south', name: 'William P. Hobby Airport' },
  IAH: { state: 'TX', region: 'south', name: 'George Bush Intercontinental Airport' },
  AUS: { state: 'TX', region: 'south', name: 'Austin-Bergstrom International Airport' },
  SAT: { state: 'TX', region: 'south', name: 'San Antonio International Airport' },
  ELP: { state: 'TX', region: 'south', name: 'El Paso International Airport' },
  CRP: { state: 'TX', region: 'south', name: 'Corpus Christi International Airport' },
  OKC: { state: 'OK', region: 'south', name: 'Will Rogers World Airport' },
  TUL: { state: 'OK', region: 'south', name: 'Tulsa International Airport' },
  XNA: { state: 'AR', region: 'south', name: 'Northwest Arkansas National Airport' },
  // Mountain / Colorado
  DEN: { state: 'CO', region: 'mountain', name: 'Denver International Airport' },
  COS: { state: 'CO', region: 'mountain', name: 'Colorado Springs Airport' },
  GJT: { state: 'CO', region: 'mountain', name: 'Grand Junction Regional Airport' },
  HDN: { state: 'CO', region: 'mountain', name: 'Yampa Valley Regional Airport' },
  EGE: { state: 'CO', region: 'mountain', name: 'Eagle County Regional Airport' },
  MTJ: { state: 'CO', region: 'mountain', name: 'Montrose Regional Airport' },
  ASE: { state: 'CO', region: 'mountain', name: 'Aspen/Pitkin County Airport' },
  DRO: { state: 'CO', region: 'mountain', name: 'Durango-La Plata County Airport' },
  GUC: { state: 'CO', region: 'mountain', name: 'Gunnison-Crested Butte Regional Airport' },
  ABQ: { state: 'NM', region: 'mountain', name: 'Albuquerque International Sunport' },
  SLC: { state: 'UT', region: 'mountain', name: 'Salt Lake City International Airport' },
  JAC: { state: 'WY', region: 'mountain', name: 'Jackson Hole Airport' },
  BZN: { state: 'MT', region: 'mountain', name: 'Bozeman Yellowstone International Airport' },
  FCA: { state: 'MT', region: 'mountain', name: 'Glacier Park International Airport' },
  BTM: { state: 'MT', region: 'mountain', name: 'Bert Mooney Airport' },
  IDA: { state: 'ID', region: 'mountain', name: 'Idaho Falls Regional Airport' },
  SUN: { state: 'ID', region: 'mountain', name: 'Friedman Memorial Airport' },
  TWF: { state: 'ID', region: 'mountain', name: 'Magic Valley Regional Airport' },
  // West
  LAX: { state: 'CA', region: 'west', name: 'Los Angeles International Airport' },
  SFO: { state: 'CA', region: 'west', name: 'San Francisco International Airport' },
  OAK: { state: 'CA', region: 'west', name: 'Oakland International Airport' },
  SAN: { state: 'CA', region: 'west', name: 'San Diego International Airport' },
  SMF: { state: 'CA', region: 'west', name: 'Sacramento International Airport' },
  BUR: { state: 'CA', region: 'west', name: 'Hollywood Burbank Airport' },
  LGB: { state: 'CA', region: 'west', name: 'Long Beach Airport' },
  SNA: { state: 'CA', region: 'west', name: 'John Wayne Airport' },
  ONT: { state: 'CA', region: 'west', name: 'Ontario International Airport' },
  PSP: { state: 'CA', region: 'west', name: 'Palm Springs International Airport' },
  FAT: { state: 'CA', region: 'west', name: 'Fresno Yosemite International Airport' },
  SBA: { state: 'CA', region: 'west', name: 'Santa Barbara Airport' },
  SBP: { state: 'CA', region: 'west', name: 'San Luis Obispo County Regional Airport' },
  MRY: { state: 'CA', region: 'west', name: 'Monterey Regional Airport' },
  LAS: { state: 'NV', region: 'west', name: 'Harry Reid International Airport' },
  RNO: { state: 'NV', region: 'west', name: 'Reno-Tahoe International Airport' },
  PHX: { state: 'AZ', region: 'west', name: 'Phoenix Sky Harbor International Airport' },
  TUS: { state: 'AZ', region: 'west', name: 'Tucson International Airport' },
  SEA: { state: 'WA', region: 'west', name: 'Seattle-Tacoma International Airport' },
  GEG: { state: 'WA', region: 'west', name: 'Spokane International Airport' },
  PDX: { state: 'OR', region: 'west', name: 'Portland International Airport' },
  EUG: { state: 'OR', region: 'west', name: 'Eugene Airport' },
  BOI: { state: 'ID', region: 'west', name: 'Boise Airport' },
  ANC: { state: 'AK', region: 'west', name: 'Ted Stevens Anchorage International Airport' },
  HNL: { state: 'HI', region: 'west', name: 'Daniel K. Inouye International Airport' },
  SJC: { state: 'CA', region: 'west', name: 'San Jose International Airport' },
  // Caribbean
  SJU: { state: 'PR', region: 'caribbean', name: 'Luis Muñoz Marín International Airport' },
  BQN: { state: 'PR', region: 'caribbean', name: 'Rafael Hernández Airport' },
  NAS: { state: 'Bahamas', region: 'caribbean', name: 'Lynden Pindling International Airport' },
  GCM: { state: 'Cayman Islands', region: 'caribbean', name: 'Owen Roberts International Airport' },
  AUA: { state: 'Aruba', region: 'caribbean', name: 'Queen Beatrix International Airport' },
  MBJ: { state: 'Jamaica', region: 'caribbean', name: 'Sangster International Airport' },
  KIN: { state: 'Jamaica', region: 'caribbean', name: 'Norman Manley International Airport' },
  // International
  CUN: { state: 'Mexico', region: 'international', name: 'Cancún International Airport' },
  PUJ: { state: 'Dominican Republic', region: 'international', name: 'Punta Cana International Airport' },
  SDQ: { state: 'Dominican Republic', region: 'international', name: 'Las Américas International Airport' },
  GUA: { state: 'Guatemala', region: 'international', name: 'La Aurora International Airport' },
  SAL: { state: 'El Salvador', region: 'international', name: 'Monseñor Óscar Arnulfo Romero International Airport' },
  PTY: { state: 'Panama', region: 'international', name: 'Tocumen International Airport' },
  BOG: { state: 'Colombia', region: 'international', name: 'El Dorado International Airport' },
  MDE: { state: 'Colombia', region: 'international', name: 'José María Córdova International Airport' },
  CTG: { state: 'Colombia', region: 'international', name: 'Rafael Núñez International Airport' },
};

export type AirportRegion = 'east' | 'west' | 'midwest' | 'south' | 'mountain' | 'caribbean' | 'international';

export interface AirportRecord {
  code: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  region: AirportRegion;
}

export interface RouteRecord {
  origin: string;
  destination: string;
  daysOfWeek: number[];
  seasonal: boolean;
  seasonStart?: string;
  seasonEnd?: string;
  estimatedDuration: number;
}

/** Haversine distance in miles between two lat/lng points. */
export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8; // Earth radius miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Estimate flight duration in minutes from distance in miles. */
export function estimateDuration(distanceMiles: number): number {
  // ~500 mph cruise + 30 min overhead (taxi/climb/descent)
  return Math.round((distanceMiles / 500) * 60 + 30);
}

/**
 * Convert average daily flights to a daysOfWeek array.
 * avgDaily = total departures in period / days in period.
 */
export function avgToDoW(avgDaily: number | undefined, totalDepartures?: number): number[] {
  // If we have totalDepartures from a 7-day window, use directly
  const freq = avgDaily ?? (totalDepartures != null ? totalDepartures / 7 : 0);

  if (freq >= 0.95) return [0, 1, 2, 3, 4, 5, 6]; // daily
  if (freq >= 0.80) return [1, 2, 3, 4, 5, 6];    // Mon–Sat
  if (freq >= 0.65) return [1, 2, 3, 4, 5];        // Mon–Fri
  if (freq >= 0.50) return [0, 2, 4, 6];            // Sun/Tue/Thu/Sat
  if (freq >= 0.35) return [1, 3, 5];               // Mon/Wed/Fri
  if (freq >= 0.22) return [1, 5];                  // Mon/Fri
  if (freq >= 0.12) return [0, 6];                  // weekends
  return [6];                                        // Saturday only
}

/** Escape a string for safe embedding in a TS string literal. */
export function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/** Sleep for ms milliseconds. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── AeroDataBox response types ────────────────────────────────────────────────

export interface AeroAirport {
  iata?: string;
  name?: string;
  shortName?: string;
  municipalityName?: string;
  location?: { lat: number; lon: number };
  countryCode?: string;
  timeZone?: string;
}

export interface AeroAirline {
  iata?: string;
  icao?: string;
  name?: string;
}

export interface AeroRouteItem {
  airport?: AeroAirport;
  airline?: AeroAirline;
  airlines?: AeroAirline[];
  countDepartures?: number;
  countArrivals?: number;
  avgDailyFlights?: number;
  // AeroDataBox actual field names (as returned by the API)
  destination?: AeroAirport;
  operators?: AeroAirline[];
  averageDailyFlights?: number;
  // Legacy alternative names
  carrier?: AeroAirline;
  carriers?: AeroAirline[];
  count?: number;
}
