import { Route } from '../../types';
import { airports } from '../../data/airports';
import {
  getOperatingDaysText,
  formatDuration,
  isRouteOperatingThisWeek,
  isRouteOperatingThisMonth,
} from '../../data/scheduleUtils';
import { getFrontierBookingUrl, getNextFlightDate, getNextFlightLabel } from '../../utils/booking';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useAppStore } from '../../stores/appStore';
import { haversineDistance } from '../../utils/geo';

interface FlightCardProps {
  route: Route;
  onHover?: (code: string | null) => void;
}

export function FlightCard({ route, onHover }: FlightCardProps) {
  const setHoveredAirport = useAppStore((s) => s.setHoveredAirport);
  const hoveredAirport = useAppStore((s) => s.hoveredAirport);
  const savedDestinations = useAppStore((s) => s.savedDestinations);
  const toggleSaved = useAppStore((s) => s.toggleSaved);

  const dest = airports.find((a) => a.code === route.destination);
  const origin = airports.find((a) => a.code === route.origin);

  const isThisWeek = isRouteOperatingThisWeek(route);
  const isThisMonth = isRouteOperatingThisMonth(route);
  const isHighlighted = hoveredAirport === route.destination;
  const isSaved = savedDestinations.includes(route.destination);

  const selectedDateStr = useAppStore((s) => s.selectedDate);
  const selectedDateObj = new Date(selectedDateStr + 'T00:00:00');
  const nextDate = getNextFlightDate(route, selectedDateObj) ?? selectedDateObj;
  const bookingUrl = getFrontierBookingUrl(route.origin, route.destination, nextDate);
  const nextLabel = getNextFlightLabel(route);

  const distance = origin && dest
    ? Math.round(haversineDistance(origin.lat, origin.lng, dest.lat, dest.lng))
    : null;

  const borderColor = isThisWeek
    ? 'border-l-frontier-green'
    : isThisMonth
    ? 'border-l-amber-500'
    : 'border-l-gray-200 dark:border-l-white/10';

  const availBadge = isThisWeek
    ? <Badge variant="green">This week</Badge>
    : isThisMonth
    ? <Badge variant="amber">This month</Badge>
    : route.seasonal
    ? <Badge variant="gray">Seasonal</Badge>
    : null;

  if (!dest) return null;

  return (
    <div
      className={[
        'group relative bg-gray-50 dark:bg-frontier-navy-light border border-gray-200 dark:border-white/8 border-l-2 rounded-xl p-4',
        'hover:bg-gray-100 dark:hover:bg-white/5 hover:border-gray-300 dark:hover:border-white/15 transition-all duration-150 cursor-default',
        isHighlighted ? 'ring-1 ring-frontier-green/40 bg-frontier-green/5' : '',
        borderColor,
      ].join(' ')}
      onMouseEnter={() => {
        setHoveredAirport(route.destination);
        onHover?.(route.destination);
      }}
      onMouseLeave={() => {
        setHoveredAirport(null);
        onHover?.(null);
      }}
    >
      {/* Top row: city + code + save button */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h3 className="text-gray-900 dark:text-white font-bold text-base leading-tight truncate">{dest.city}</h3>
          <p className="text-gray-500 dark:text-white/40 text-xs mt-0.5 truncate">{dest.name}</p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <div className="flex items-center gap-1.5">
            {/* Save/heart button */}
            <button
              onClick={() => toggleSaved(route.destination)}
              title={isSaved ? 'Remove from saved' : 'Save destination'}
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg transition-colors text-gray-300 dark:text-white/20 hover:text-red-400 dark:hover:text-red-400"
            >
              <svg
                className="w-4 h-4"
                fill={isSaved ? 'currentColor' : 'none'}
                viewBox="0 0 24 24"
                stroke="currentColor"
                style={{ color: isSaved ? '#f87171' : undefined }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>
            <Badge variant="code">{dest.code}</Badge>
          </div>
          {availBadge}
        </div>
      </div>

      {/* Details row */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        {/* Days chips */}
        <div className="flex items-center gap-1.5">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, i) => {
            const active = route.daysOfWeek.includes(i);
            return (
              <span
                key={i}
                className={[
                  'w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold',
                  active
                    ? 'bg-frontier-green/30 text-frontier-green'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-300 dark:text-white/20',
                ].join(' ')}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-white/50 mb-3">
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {formatDuration(route.estimatedDuration)}
        </span>
        {distance !== null && (
          <span className="flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            {distance.toLocaleString()} mi
          </span>
        )}
        <span className="ml-auto font-medium text-gray-600 dark:text-white/70 capitalize">
          {getOperatingDaysText(route.daysOfWeek)}
        </span>
      </div>

      {/* Next flight indicator */}
      <div className="flex items-center gap-1.5 mb-3">
        <span className="text-gray-400 dark:text-white/30 text-xs">Next flight:</span>
        <span className={`text-xs font-semibold ${nextLabel === 'Today' ? 'text-frontier-green' : 'text-gray-600 dark:text-white/60'}`}>
          {nextLabel}
        </span>
        {nextLabel === 'Today' && (
          <span className="w-1.5 h-1.5 rounded-full bg-frontier-green animate-pulse" />
        )}
      </div>

      {/* Book button */}
      <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="block">
        <Button variant="primary" size="sm" className="w-full">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          Book on Frontier
        </Button>
      </a>
    </div>
  );
}
