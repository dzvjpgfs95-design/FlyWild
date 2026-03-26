import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { routes } from '../data/routes';
import { airports } from '../data/airports';
import { getRoutesFromAirport, isRouteOperatingThisWeek, isRouteOperatingThisMonth } from '../data/scheduleUtils';
import { haversineDistance } from '../utils/geo';
import { getNextFlightDate } from '../utils/booking';
import { useAppStore } from '../stores/appStore';
import { Route } from '../types';

function fetchRoutesForAirport(airportCode: string): Route[] {
  return getRoutesFromAirport(routes, airportCode);
}

export function useRoutes() {
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const filterPeriod = useAppStore((s) => s.filterPeriod);
  const filterRegion = useAppStore((s) => s.filterRegion);
  const filterDayOfWeek = useAppStore((s) => s.filterDayOfWeek);
  const sortOrder = useAppStore((s) => s.sortOrder);

  const { data: rawRoutes = [] } = useQuery({
    queryKey: ['routes', selectedAirport],
    queryFn: () => (selectedAirport ? fetchRoutesForAirport(selectedAirport) : []),
    enabled: !!selectedAirport,
    staleTime: Infinity,
  });

  const originAirport = useMemo(
    () => airports.find((a) => a.code === selectedAirport),
    [selectedAirport]
  );

  const filtered = useMemo(() => {
    let result = rawRoutes;

    // Period filter
    if (filterPeriod === 'week') {
      result = result.filter((r) => isRouteOperatingThisWeek(r));
    } else if (filterPeriod === 'month') {
      result = result.filter((r) => isRouteOperatingThisMonth(r));
    }

    // Region filter
    if (filterRegion) {
      result = result.filter((r) => {
        const dest = airports.find((a) => a.code === r.destination);
        return dest?.region === filterRegion;
      });
    }

    // Day of week filter
    if (filterDayOfWeek !== null) {
      result = result.filter((r) => r.daysOfWeek.includes(filterDayOfWeek));
    }

    // Sort
    result = [...result].sort((a, b) => {
      if (sortOrder === 'alpha') {
        const destA = airports.find((x) => x.code === a.destination)?.city ?? a.destination;
        const destB = airports.find((x) => x.code === b.destination)?.city ?? b.destination;
        return destA.localeCompare(destB);
      }
      if (sortOrder === 'frequency') {
        return b.daysOfWeek.length - a.daysOfWeek.length;
      }
      if (sortOrder === 'distance' && originAirport) {
        const destA = airports.find((x) => x.code === a.destination);
        const destB = airports.find((x) => x.code === b.destination);
        if (!destA || !destB) return 0;
        const dA = haversineDistance(originAirport.lat, originAirport.lng, destA.lat, destA.lng);
        const dB = haversineDistance(originAirport.lat, originAirport.lng, destB.lat, destB.lng);
        return dA - dB;
      }
      if (sortOrder === 'next') {
        const da = getNextFlightDate(a);
        const db = getNextFlightDate(b);
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return da.getTime() - db.getTime();
      }
      return 0;
    });

    return result;
  }, [rawRoutes, filterPeriod, filterRegion, filterDayOfWeek, sortOrder, originAirport]);

  return { routes: filtered, rawRoutes, isLoading: false };
}
