export interface Airport {
  code: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  region: 'east' | 'west' | 'midwest' | 'south' | 'mountain' | 'caribbean' | 'international';
}

export interface Route {
  origin: string;
  destination: string;
  daysOfWeek: number[]; // 0=Sun..6=Sat
  seasonal: boolean;
  seasonStart?: string; // MM-DD format
  seasonEnd?: string;   // MM-DD format
  estimatedDuration: number; // minutes
}

export type ViewMode = 'map' | 'calendar';
export type CalendarMode = 'week' | 'month';
export type FilterPeriod = 'week' | 'month' | 'all';
export type SortOrder = 'alpha' | 'frequency' | 'distance' | 'next';
