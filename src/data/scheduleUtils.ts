import { Route } from '../types';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getRoutesFromAirport(routes: Route[], airportCode: string): Route[] {
  return routes.filter((r) => r.origin === airportCode);
}

export function isSeasonallyActive(route: Route, date?: Date): boolean {
  if (!route.seasonal) return true;
  if (!route.seasonStart || !route.seasonEnd) return true;

  const d = date ?? new Date();
  const month = d.getMonth() + 1; // 1–12
  const day = d.getDate();
  const current = month * 100 + day; // e.g. 315 = March 15

  const [startMStr, startDStr] = route.seasonStart.split('-');
  const [endMStr, endDStr] = route.seasonEnd.split('-');
  const start = parseInt(startMStr, 10) * 100 + parseInt(startDStr, 10);
  const end = parseInt(endMStr, 10) * 100 + parseInt(endDStr, 10);

  if (start <= end) {
    // e.g. Oct 15 → Apr 30: doesn't wrap year, simple range
    return current >= start && current <= end;
  } else {
    // e.g. Nov 15 → Apr 15: wraps across new year
    return current >= start || current <= end;
  }
}

export function isRouteOperatingToday(route: Route, date: Date = new Date()): boolean {
  if (!isSeasonallyActive(route, date)) return false;
  return route.daysOfWeek.includes(date.getDay());
}

export function isRouteOperatingThisWeek(route: Route, startDate: Date = new Date()): boolean {
  if (!isSeasonallyActive(route, startDate)) return false;
  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    if (route.daysOfWeek.includes(d.getDay())) return true;
  }
  return false;
}

export function isRouteOperatingThisMonth(route: Route, date: Date = new Date()): boolean {
  if (!isSeasonallyActive(route, date)) return false;
  // A route operates this calendar month if any of its operating days appear in the month
  const year = date.getFullYear();
  const month = date.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const candidate = new Date(year, month, d);
    if (route.daysOfWeek.includes(candidate.getDay())) return true;
  }
  return false;
}

export function getOperatingDaysText(daysOfWeek: number[]): string {
  if (daysOfWeek.length === 7) return 'Daily';

  const sorted = [...daysOfWeek].sort((a, b) => a - b);

  // Check common patterns
  if (sorted.join() === [1, 2, 3, 4, 5].join()) return 'Mon–Fri';
  if (sorted.join() === [0, 6].join()) return 'Weekends';
  if (sorted.join() === [0, 5, 6].join()) return 'Fri–Sun';
  if (sorted.join() === [1, 3, 5].join()) return 'Mon/Wed/Fri';
  if (sorted.join() === [2, 4, 6].join()) return 'Tue/Thu/Sat';
  if (sorted.join() === [0, 2, 4, 6].join()) return 'Sun/Tue/Thu/Sat';
  if (sorted.join() === [1, 3, 5, 6].join()) return 'Mon/Wed/Fri/Sat';
  if (sorted.join() === [0, 4, 5, 6].join()) return 'Thu–Sun';
  if (sorted.join() === [1, 5].join()) return 'Mon/Fri';

  return sorted.map((d) => DAY_NAMES[d]).join('/');
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
