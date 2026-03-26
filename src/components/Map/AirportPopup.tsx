import { Popup } from 'react-map-gl';
import { Airport, Route } from '../../types';
import { getOperatingDaysText, formatDuration, isRouteOperatingThisWeek, isRouteOperatingThisMonth } from '../../data/scheduleUtils';
import { getFrontierBookingUrl, getNextFlightDate } from '../../utils/booking';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface AirportPopupProps {
  airport: Airport;
  route: Route;
  onClose: () => void;
  anchor?: 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

export function AirportPopup({ airport, route, onClose, anchor = 'bottom' }: AirportPopupProps) {
  const operatesThisWeek = isRouteOperatingThisWeek(route);
  const operatesThisMonth = isRouteOperatingThisMonth(route);
  const nextDate = getNextFlightDate(route) ?? new Date();

  const availability = operatesThisWeek ? 'week' : operatesThisMonth ? 'month' : 'seasonal';
  const badgeVariant = availability === 'week' ? 'green' : availability === 'month' ? 'amber' : 'gray';
  const availLabel = availability === 'week' ? 'This week' : availability === 'month' ? 'This month' : route.seasonal ? 'Seasonal' : 'Schedule varies';

  const bookingUrl = getFrontierBookingUrl(route.origin, route.destination, nextDate);

  // Offset: push away from the dot based on anchor direction
  const offset: number = anchor === 'top' ? -14 : 14;

  return (
    <Popup
      longitude={airport.lng}
      latitude={airport.lat}
      anchor={anchor}
      onClose={onClose}
      closeButton={false}
      closeOnClick={false}
      offset={offset}
      className="flywild-popup"
      maxWidth="260px"
    >
      <div className="bg-white dark:bg-frontier-navy-light border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden shadow-2xl min-w-[220px]">
        {/* Header */}
        <div className="flex items-start justify-between p-3 pb-2 border-b border-gray-200 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <Badge variant="code">{airport.code}</Badge>
              <Badge variant={badgeVariant}>{availLabel}</Badge>
            </div>
            <p className="text-gray-900 dark:text-white font-semibold text-sm leading-tight">{airport.city}</p>
            <p className="text-gray-500 dark:text-white/50 text-xs">{airport.name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/80 transition-colors ml-2 mt-0.5 flex-shrink-0 min-w-[32px] min-h-[32px] flex items-center justify-center"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Route details */}
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-white/50">Operates</span>
            <span className="text-gray-900 dark:text-white/90 font-medium">{getOperatingDaysText(route.daysOfWeek)}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-white/50">Flight time</span>
            <span className="text-gray-900 dark:text-white/90 font-medium">{formatDuration(route.estimatedDuration)}</span>
          </div>
          {route.seasonal && route.seasonStart && route.seasonEnd && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500 dark:text-white/50">Season</span>
              <span className="text-amber-600 dark:text-amber-300 font-medium">
                {route.seasonStart} – {route.seasonEnd}
              </span>
            </div>
          )}
        </div>

        {/* Book button */}
        <div className="px-3 pb-3">
          <a
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button variant="primary" size="sm" className="w-full">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Book on Frontier
            </Button>
          </a>
        </div>
      </div>
    </Popup>
  );
}
