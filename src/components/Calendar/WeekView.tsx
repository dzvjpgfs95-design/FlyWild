import { useState } from 'react';
import { useRoutes } from '../../hooks/useRoutes';
import { airports } from '../../data/airports';
import { isRouteOperatingToday, formatDuration, getOperatingDaysText } from '../../data/scheduleUtils';
import { getFrontierBookingUrl } from '../../utils/booking';
import { Badge } from '../ui/Badge';

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getWeekDates(startDate: Date): Date[] {
  const result: Date[] = [];
  const start = new Date(startDate);
  start.setDate(start.getDate() - start.getDay());
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    result.push(d);
  }
  return result;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

export function WeekView() {
  const { routes } = useRoutes();
  const [weekOffset, setWeekOffset] = useState(0);

  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + weekOffset * 7);
  const weekDates = getWeekDates(baseDate);
  const today = new Date();

  const weekLabel = `${weekDates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${weekDates[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  if (routes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-white/40 text-sm p-8 text-center">
        No routes to display. Select a departure airport first.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Week navigation — arrows close to the date label */}
      <div className="flex items-center justify-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-white/8 flex-shrink-0">
        <button
          onClick={() => setWeekOffset((o) => o - 1)}
          className="p-1.5 text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 min-w-[32px] min-h-[32px] flex items-center justify-center"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="text-center">
          <div className="text-gray-900 dark:text-white text-sm font-semibold">{weekLabel}</div>
          {weekOffset !== 0 && (
            <button
              onClick={() => setWeekOffset(0)}
              className="text-xs text-frontier-green hover:text-frontier-green-light mt-0.5"
            >
              Back to this week
            </button>
          )}
        </div>
        <button
          onClick={() => setWeekOffset((o) => o + 1)}
          className="p-1.5 text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 min-w-[32px] min-h-[32px] flex items-center justify-center"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs border-collapse min-w-[520px]">
          <thead className="sticky top-0 z-10 bg-white dark:bg-frontier-navy">
            <tr>
              <th className="text-left px-3 py-2 text-gray-400 dark:text-white/40 font-medium w-32 border-b border-gray-200 dark:border-white/8">Destination</th>
              {weekDates.map((date, i) => {
                const isToday = isSameDay(date, today);
                return (
                  <th key={i} className={[
                    'px-1 py-2 text-center font-medium border-b border-gray-200 dark:border-white/8 w-14',
                    isToday ? 'text-frontier-green' : 'text-gray-400 dark:text-white/50',
                  ].join(' ')}>
                    <div>{DAY_SHORT[date.getDay()]}</div>
                    <div className={[
                      'w-6 h-6 rounded-full flex items-center justify-center mx-auto mt-0.5',
                      isToday ? 'bg-frontier-green text-white font-bold' : 'text-gray-400 dark:text-white/40',
                    ].join(' ')}>
                      {date.getDate()}
                    </div>
                  </th>
                );
              })}
              <th className="text-left px-2 py-2 text-gray-400 dark:text-white/40 font-medium border-b border-gray-200 dark:border-white/8">Info</th>
            </tr>
          </thead>
          <tbody>
            {routes.map((route) => {
              const dest = airports.find((a) => a.code === route.destination);
              if (!dest) return null;
              return (
                <tr key={`${route.origin}-${route.destination}`} className="hover:bg-gray-50 dark:hover:bg-white/3 border-b border-gray-100 dark:border-white/5 group">
                  {/* Destination */}
                  <td className="px-3 py-2.5">
                    <div className="text-gray-900 dark:text-white/90 font-medium truncate max-w-[110px]">{dest.city}</div>
                    <Badge variant="code">{dest.code}</Badge>
                  </td>

                  {/* Day cells */}
                  {weekDates.map((date, i) => {
                    const operates = isRouteOperatingToday(route, date);
                    const bookingUrl = operates ? getFrontierBookingUrl(route.origin, route.destination, date) : '#';
                    const isToday = isSameDay(date, today);
                    return (
                      <td key={i} className={[
                        'px-1 py-2.5 text-center',
                        isToday ? 'bg-frontier-green/5' : '',
                      ].join(' ')}>
                        {operates ? (
                          <a
                            href={bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Book ${route.origin}→${dest.code} on ${date.toLocaleDateString()}`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-frontier-green/20 hover:bg-frontier-green/50 text-frontier-green hover:text-white transition-colors border border-frontier-green/20 hover:border-frontier-green/50"
                          >
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                            </svg>
                          </a>
                        ) : (
                          <span className="inline-flex items-center justify-center w-7 h-7 text-gray-200 dark:text-white/10">
                            —
                          </span>
                        )}
                      </td>
                    );
                  })}

                  {/* Info cell */}
                  <td className="px-2 py-2.5">
                    <div className="text-gray-400 dark:text-white/40">{formatDuration(route.estimatedDuration)}</div>
                    <div className="text-gray-300 dark:text-white/25 truncate max-w-[80px]">{getOperatingDaysText(route.daysOfWeek)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
