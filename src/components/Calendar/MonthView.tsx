import { useState } from 'react';
import { useRoutes } from '../../hooks/useRoutes';
import { airports } from '../../data/airports';
import { isRouteOperatingToday, formatDuration } from '../../data/scheduleUtils';
import { getFrontierBookingUrl } from '../../utils/booking';
import { Badge } from '../ui/Badge';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = [];
  const d = new Date(year, month, 1);
  while (d.getMonth() === month) {
    days.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

export function MonthView() {
  const { routes } = useRoutes();
  const today = new Date();
  const [monthOffset, setMonthOffset] = useState(0);

  const targetDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);

  const monthLabel = `${MONTH_NAMES[month]} ${year}`;

  if (routes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-white/40 text-sm p-8 text-center">
        No routes to display. Select a departure airport first.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Month navigation */}
      <div className="flex items-center justify-center gap-2 px-4 py-3 border-b border-gray-200 dark:border-white/8 flex-shrink-0">
        <button
          onClick={() => setMonthOffset((o) => o - 1)}
          className="p-1.5 text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 min-w-[32px] min-h-[32px] flex items-center justify-center"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="text-center">
          <div className="text-gray-900 dark:text-white text-sm font-semibold">{monthLabel}</div>
          {monthOffset !== 0 && (
            <button
              onClick={() => setMonthOffset(0)}
              className="text-xs text-frontier-green hover:text-frontier-green-light mt-0.5"
            >
              This month
            </button>
          )}
        </div>
        <button
          onClick={() => setMonthOffset((o) => o + 1)}
          className="p-1.5 text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 min-w-[32px] min-h-[32px] flex items-center justify-center"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Scrollable grid */}
      <div className="flex-1 overflow-auto">
        <table className="text-xs border-collapse" style={{ minWidth: `${80 + daysInMonth.length * 22}px` }}>
          <thead className="sticky top-0 z-10 bg-white dark:bg-frontier-navy">
            <tr>
              <th className="text-left px-3 py-2 text-gray-400 dark:text-white/40 font-medium w-32 border-b border-gray-200 dark:border-white/8 sticky left-0 bg-white dark:bg-frontier-navy z-20">
                Destination
              </th>
              {daysInMonth.map((date, i) => {
                const isToday = date.toDateString() === today.toDateString();
                const dow = date.getDay();
                const isWeekend = dow === 0 || dow === 6;
                return (
                  <th
                    key={i}
                    className={[
                      'px-0 py-2 text-center font-medium border-b border-gray-200 dark:border-white/8',
                      isToday ? 'text-frontier-green bg-frontier-green/5' : isWeekend ? 'text-gray-400 dark:text-white/40' : 'text-gray-300 dark:text-white/25',
                    ].join(' ')}
                    style={{ width: 22 }}
                  >
                    <div className="text-[9px]">{'SMTWTFS'[dow]}</div>
                    <div className={isToday ? 'text-frontier-green font-bold text-[11px]' : 'text-[11px]'}>
                      {date.getDate()}
                    </div>
                  </th>
                );
              })}
              <th className="px-2 py-2 text-gray-400 dark:text-white/40 font-medium border-b border-gray-200 dark:border-white/8">Dur</th>
            </tr>
          </thead>
          <tbody>
            {routes.map((route) => {
              const dest = airports.find((a) => a.code === route.destination);
              if (!dest) return null;

              const operatingDays = daysInMonth.filter((d) => isRouteOperatingToday(route, d));
              const operatingCount = operatingDays.length;

              return (
                <tr key={`${route.origin}-${route.destination}`} className="hover:bg-gray-50 dark:hover:bg-white/3 border-b border-gray-100 dark:border-white/5">
                  {/* Destination */}
                  <td className="px-3 py-2 sticky left-0 bg-gray-50 dark:bg-frontier-navy-light z-10">
                    <div className="text-gray-900 dark:text-white/90 font-medium truncate max-w-[110px] text-[11px]">{dest.city}</div>
                    <Badge variant="code">{dest.code}</Badge>
                  </td>

                  {/* Day cells */}
                  {daysInMonth.map((date, i) => {
                    const operates = isRouteOperatingToday(route, date);
                    const isToday = date.toDateString() === today.toDateString();
                    const dow = date.getDay();
                    const isWeekend = dow === 0 || dow === 6;
                    const bookingUrl = operates ? getFrontierBookingUrl(route.origin, route.destination, date) : '#';

                    return (
                      <td
                        key={i}
                        className={[
                          'text-center p-0',
                          isToday ? 'bg-frontier-green/5' : isWeekend ? 'bg-gray-50 dark:bg-white/2' : '',
                        ].join(' ')}
                        style={{ width: 22 }}
                      >
                        {operates ? (
                          <a
                            href={bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Book ${route.origin}→${dest.code} on ${date.toLocaleDateString()}`}
                            className="block w-full h-6 flex items-center justify-center"
                          >
                            <span className={[
                              'w-3.5 h-3.5 rounded-sm flex items-center justify-center',
                              isToday
                                ? 'bg-frontier-green'
                                : 'bg-frontier-green/35 hover:bg-frontier-green/60',
                              'transition-colors',
                            ].join(' ')} />
                          </a>
                        ) : (
                          <span className="block w-full h-6" />
                        )}
                      </td>
                    );
                  })}

                  {/* Duration + count */}
                  <td className="px-2 py-2 text-gray-400 dark:text-white/40 whitespace-nowrap">
                    <div>{formatDuration(route.estimatedDuration)}</div>
                    <div className="text-gray-300 dark:text-white/25">{operatingCount}d</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 px-4 py-2 border-t border-gray-200 dark:border-white/8 text-xs text-gray-400 dark:text-white/30">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-frontier-green/35 block" /> Operates (click to book)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-frontier-green block" /> Today
        </span>
      </div>
    </div>
  );
}
