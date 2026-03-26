import { Route } from '../types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Generates a Frontier Airlines booking deep-link for a specific route and date.
 * Format: https://booking.flyfrontier.com/Flight/InternalSelect?o1=RSW&d1=DEN&dd1=Mar+25%2C+2026&ADT=1&mon=true
 */
export function getFrontierBookingUrl(
  origin: string,
  destination: string,
  date: Date
): string {
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();      // no zero-padding
  const year = date.getFullYear();
  const dateStr = `${month} ${day}, ${year}`; // e.g. "Mar 25, 2026"

  // URLSearchParams encodes space → + and comma → %2C, matching Frontier's expected format
  const params = new URLSearchParams({
    o1: origin,
    d1: destination,
    dd1: dateStr,
    ADT: '1',
    mon: 'true',
  });
  return `https://booking.flyfrontier.com/Flight/InternalSelect?${params.toString()}`;
}

/**
 * Returns a human-readable label for the next flight on a route, relative to today.
 * e.g. "Today", "Tomorrow", "Thu", "Apr 2"
 */
export function getNextFlightLabel(route: Route): string {
  const next = getNextFlightDate(route);
  if (!next) return 'No upcoming flights';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextMidnight = new Date(next);
  nextMidnight.setHours(0, 0, 0, 0);
  const diff = Math.round((nextMidnight.getTime() - today.getTime()) / 86_400_000);

  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff < 7) {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][next.getDay()];
  }
  return next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Returns the next calendar date on which a route operates, starting from fromDate
 * (defaults to today). Returns null if the route is not seasonally active within
 * the next 365 days.
 */
export function getNextFlightDate(route: Route, fromDate: Date = new Date()): Date | null {
  const start = new Date(fromDate);
  start.setHours(0, 0, 0, 0);

  for (let i = 0; i < 365; i++) {
    const candidate = new Date(start);
    candidate.setDate(start.getDate() + i);

    if (route.daysOfWeek.includes(candidate.getDay())) {
      // Check seasonal window
      if (route.seasonal && route.seasonStart && route.seasonEnd) {
        const month = candidate.getMonth() + 1;
        const day = candidate.getDate();
        const current = month * 100 + day;

        const [startMStr, startDStr] = route.seasonStart.split('-');
        const [endMStr, endDStr] = route.seasonEnd.split('-');
        const seasonStart = parseInt(startMStr, 10) * 100 + parseInt(startDStr, 10);
        const seasonEnd = parseInt(endMStr, 10) * 100 + parseInt(endDStr, 10);

        let inSeason: boolean;
        if (seasonStart <= seasonEnd) {
          inSeason = current >= seasonStart && current <= seasonEnd;
        } else {
          inSeason = current >= seasonStart || current <= seasonEnd;
        }

        if (!inSeason) continue;
      }

      return candidate;
    }
  }

  return null;
}
