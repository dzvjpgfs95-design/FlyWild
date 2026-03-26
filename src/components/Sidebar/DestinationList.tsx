import { useRef, useEffect, useMemo, useState } from 'react';
import { useRoutes } from '../../hooks/useRoutes';
import { useAppStore } from '../../stores/appStore';
import { FlightCard } from './FlightCard';
import { SavedList } from './SavedList';
import { Button } from '../ui/Button';
import { FilterPeriod, SortOrder, Route } from '../../types';
import { airports } from '../../data/airports';
import {
  isRouteOperatingThisWeek,
  isSeasonallyActive,
} from '../../data/scheduleUtils';
import { getFrontierBookingUrl } from '../../utils/booking';

const REGIONS = [
  { value: 'east', label: 'East' },
  { value: 'midwest', label: 'Midwest' },
  { value: 'south', label: 'South' },
  { value: 'mountain', label: 'Mountain' },
  { value: 'west', label: 'West' },
  { value: 'caribbean', label: 'Caribbean' },
  { value: 'international', label: 'Intl' },
];

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ── Today section ─────────────────────────────────────────────────────────────

function TodayCard({ route, date }: { route: Route; date: Date }) {
  const dest = airports.find((a) => a.code === route.destination);
  if (!dest) return null;
  const bookingUrl = getFrontierBookingUrl(route.origin, route.destination, date);
  return (
    <div className="flex items-center gap-3 bg-frontier-green/8 dark:bg-frontier-green/12 border border-frontier-green/20 dark:border-frontier-green/25 rounded-xl px-3 py-2.5">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-bold text-gray-900 dark:text-white text-sm truncate">{dest.city}</span>
          <span className="text-[11px] text-gray-400 dark:text-white/35 font-mono flex-shrink-0">{dest.code}</span>
        </div>
        <span className="text-[11px] text-frontier-green font-semibold">Flies today</span>
      </div>
      <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
        <span className="inline-flex items-center gap-1 text-xs bg-frontier-green hover:bg-frontier-green-light text-white px-2.5 py-1.5 rounded-lg font-semibold transition-colors">
          Book
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </span>
      </a>
    </div>
  );
}

function TodaySection({
  todayRoutes,
  selectedAirport,
  selectedDateObj,
}: {
  todayRoutes: Route[];
  selectedAirport: string;
  selectedDateObj: Date;
}) {
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const selMidnight = new Date(selectedDateObj);
  selMidnight.setHours(0, 0, 0, 0);
  const diffDays = Math.round((selMidnight.getTime() - todayMidnight.getTime()) / 86_400_000);

  const dayLabel = selectedDateObj.toLocaleDateString('en-US', { weekday: 'long' });
  const datePrefix = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' :
    selectedDateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div className="px-4 pt-3 pb-3 border-b border-gray-200 dark:border-white/8">
      <div className="flex items-center gap-2 mb-2.5">
        {diffDays === 0 && <span className="w-2 h-2 rounded-full bg-frontier-green animate-pulse flex-shrink-0" />}
        <h3 className="text-xs font-bold text-gray-700 dark:text-white/70 uppercase tracking-wide">
          {datePrefix} · {dayLabel}
        </h3>
      </div>
      {todayRoutes.length === 0 ? (
        <p className="text-xs text-gray-400 dark:text-white/35 py-0.5">
          No Frontier flights from {selectedAirport} on {datePrefix.toLowerCase()}
        </p>
      ) : (
        <div className="space-y-1.5">
          {todayRoutes.map((r) => (
            <TodayCard key={r.destination} route={r} date={selectedDateObj} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── This-week section ─────────────────────────────────────────────────────────

function ThisWeekSection({ routes: allRoutes }: { routes: Route[] }) {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());

  const groups = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const result: { label: string; dow: number; routes: Route[] }[] = [];
    for (let i = 1; i <= 6; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dow = d.getDay();
      const dayRoutes = allRoutes.filter(
        (r) => r.daysOfWeek.includes(dow) && isSeasonallyActive(r, d)
      );
      if (dayRoutes.length > 0) {
        const label = i === 1 ? `Tomorrow (${DAY_ABBR[dow]})` : DAY_ABBR[dow];
        result.push({ label, dow, routes: dayRoutes });
      }
    }
    return result;
  }, [allRoutes]);

  if (groups.length === 0) return null;

  const toggle = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="px-4 pt-3 pb-3 border-b border-gray-200 dark:border-white/8">
      <h3 className="text-xs font-bold text-gray-700 dark:text-white/70 uppercase tracking-wide mb-2.5">
        Coming up this week
      </h3>
      <div className="space-y-3">
        {groups.map((group) => {
          const expandedForGroup = group.routes.filter((r) =>
            expandedKeys.has(`${group.dow}-${r.destination}`)
          );
          return (
            <div key={group.label}>
              <p className="text-[11px] font-semibold text-gray-500 dark:text-white/40 mb-1.5">
                {group.label}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.routes.map((route) => {
                  const key = `${group.dow}-${route.destination}`;
                  const isExpanded = expandedKeys.has(key);
                  return (
                    <button
                      key={key}
                      onClick={() => toggle(key)}
                      className={[
                        'px-2.5 py-1 text-xs font-bold rounded-lg border transition-all',
                        isExpanded
                          ? 'bg-frontier-green text-white border-frontier-green'
                          : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-white/60 border-gray-200 dark:border-white/10 hover:border-frontier-green/50 hover:text-frontier-green dark:hover:text-frontier-green',
                      ].join(' ')}
                    >
                      {route.destination}
                    </button>
                  );
                })}
              </div>
              {expandedForGroup.length > 0 && (
                <div className="mt-2 space-y-2">
                  {expandedForGroup.map((route) => (
                    <FlightCard key={route.destination} route={route} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function DestinationList() {
  const { routes, rawRoutes } = useRoutes();
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const filterPeriod = useAppStore((s) => s.filterPeriod);
  const filterRegion = useAppStore((s) => s.filterRegion);
  const filterDayOfWeek = useAppStore((s) => s.filterDayOfWeek);
  const sortOrder = useAppStore((s) => s.sortOrder);
  const sidebarTab = useAppStore((s) => s.sidebarTab);
  const setSidebarTab = useAppStore((s) => s.setSidebarTab);
  const setFilterPeriod = useAppStore((s) => s.setFilterPeriod);
  const setFilterRegion = useAppStore((s) => s.setFilterRegion);
  const setSortOrder = useAppStore((s) => s.setSortOrder);
  const setFilterDayOfWeek = useAppStore((s) => s.setFilterDayOfWeek);
  const savedDestinations = useAppStore((s) => s.savedDestinations);
  const selectedDateStr = useAppStore((s) => s.selectedDate);
  const selectedDateObj = useMemo(() => new Date(selectedDateStr + 'T00:00:00'), [selectedDateStr]);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [filterPeriod, filterRegion, filterDayOfWeek, sortOrder]);

  // Routes with region+day filters applied but NOT period filter — used for Today/Week sections
  const regionDayFiltered = useMemo(() => {
    return rawRoutes.filter((r) => {
      if (filterRegion) {
        const dest = airports.find((a) => a.code === r.destination);
        if (dest?.region !== filterRegion) return false;
      }
      if (filterDayOfWeek !== null && !r.daysOfWeek.includes(filterDayOfWeek)) return false;
      return true;
    });
  }, [rawRoutes, filterRegion, filterDayOfWeek]);

  // Routes that operate on the selected date (by day of week + seasonal check)
  const todayRoutes = useMemo(
    () => regionDayFiltered.filter(
      (r) => r.daysOfWeek.includes(selectedDateObj.getDay()) && isSeasonallyActive(r, selectedDateObj)
    ),
    [regionDayFiltered, selectedDateObj]
  );

  // Main list: period-filtered routes that are NOT operating this week
  // (today + this-week sections handle those above)
  const beyondRoutes = useMemo(
    () => routes.filter((r) => !isRouteOperatingThisWeek(r)),
    [routes]
  );

  if (!selectedAirport) {
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <TabRow sidebarTab={sidebarTab} setSidebarTab={setSidebarTab} savedCount={savedDestinations.length} />
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
          <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-frontier-green/10 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-400 dark:text-frontier-green/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </div>
          <p className="text-gray-600 dark:text-white/60 text-sm font-medium">Select a departure airport</p>
          <p className="text-gray-400 dark:text-white/30 text-xs mt-1">Search above or tap any dot on the map</p>
        </div>
      </div>
    );
  }

  const isEmpty =
    todayRoutes.length === 0 &&
    regionDayFiltered.filter((r) => isRouteOperatingThisWeek(r)).length === 0 &&
    beyondRoutes.length === 0;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <TabRow sidebarTab={sidebarTab} setSidebarTab={setSidebarTab} savedCount={savedDestinations.length} />

      {sidebarTab === 'saved' ? (
        <SavedList />
      ) : (
        <>
          {/* ── Prominent period filter ───────────────────────────────────── */}
          <div className="px-4 pt-3 pb-2 flex-shrink-0">
            <div className="flex rounded-xl bg-gray-100 dark:bg-white/5 p-0.5 gap-0.5">
              {(['week', 'month', 'all'] as FilterPeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setFilterPeriod(p)}
                  className={[
                    'flex-1 py-2 text-xs font-semibold rounded-[10px] capitalize transition-all',
                    filterPeriod === p
                      ? 'bg-white dark:bg-frontier-navy-light text-frontier-green shadow-sm'
                      : 'text-gray-500 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/60',
                  ].join(' ')}
                >
                  {p === 'all' ? 'All routes' : `This ${p}`}
                </button>
              ))}
            </div>
          </div>

          {/* ── Secondary filters ─────────────────────────────────────────── */}
          <div className="px-4 pb-3 space-y-2 border-b border-gray-200 dark:border-white/8 flex-shrink-0">
            {/* Sort order */}
            <div className="flex items-center gap-2">
              <span className="text-gray-400 dark:text-white/30 text-xs flex-shrink-0">Sort:</span>
              <div className="flex gap-1">
                {([
                  { value: 'next', label: 'Soon' },
                  { value: 'frequency', label: 'Freq' },
                  { value: 'alpha', label: 'A–Z' },
                  { value: 'distance', label: 'Dist' },
                ] as { value: SortOrder; label: string }[]).map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setSortOrder(s.value)}
                    className={[
                      'px-2 py-1 text-xs font-medium rounded-md transition-colors',
                      sortOrder === s.value
                        ? 'bg-gray-200 dark:bg-white/15 text-gray-900 dark:text-white'
                        : 'text-gray-400 dark:text-white/40 hover:text-gray-600 dark:hover:text-white/60',
                    ].join(' ')}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="ml-auto text-gray-400 dark:text-white/25 text-xs">
                {routes.length}/{rawRoutes.length}
              </div>
            </div>

            {/* Region pills */}
            <div className="flex gap-1 flex-wrap">
              {REGIONS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setFilterRegion(filterRegion === r.value ? null : r.value)}
                  className={[
                    'px-2 py-0.5 text-xs rounded-full border transition-colors',
                    filterRegion === r.value
                      ? 'bg-frontier-green/25 border-frontier-green/50 text-frontier-green'
                      : 'border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/40 hover:border-gray-300 dark:hover:border-white/25 hover:text-gray-700 dark:hover:text-white/60',
                  ].join(' ')}
                >
                  {r.label}
                </button>
              ))}
              {filterRegion && (
                <button
                  onClick={() => setFilterRegion(null)}
                  className="px-2 py-0.5 text-xs rounded-full border border-red-400/30 text-red-500 hover:border-red-400/50 transition-colors"
                >
                  ✕ clear
                </button>
              )}
            </div>

            {/* Day-of-week filter */}
            <div className="flex items-center gap-1">
              <span className="text-gray-400 dark:text-white/30 text-xs flex-shrink-0 mr-1">Day:</span>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((label, i) => (
                <button
                  key={i}
                  onClick={() => setFilterDayOfWeek(filterDayOfWeek === i ? null : i)}
                  className={[
                    'w-8 h-8 text-[11px] font-semibold rounded transition-colors',
                    filterDayOfWeek === i
                      ? 'bg-frontier-green text-white'
                      : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/40 hover:bg-gray-200 dark:hover:bg-white/10 hover:text-gray-700 dark:hover:text-white/70',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Scrollable content area ────────────────────────────────────── */}
          <div ref={listRef} className="flex-1 overflow-y-auto">
            {/* Today section */}
            <TodaySection todayRoutes={todayRoutes} selectedAirport={selectedAirport} selectedDateObj={selectedDateObj} />

            {/* Coming up this week */}
            <ThisWeekSection routes={regionDayFiltered} />

            {/* Beyond-this-week routes */}
            {beyondRoutes.length > 0 && (
              <div className="px-4 pt-4 pb-3 space-y-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-px flex-1 bg-gray-200 dark:bg-white/8" />
                  <span className="text-[11px] text-gray-400 dark:text-white/30 font-semibold uppercase tracking-wide">
                    Later
                  </span>
                  <div className="h-px flex-1 bg-gray-200 dark:bg-white/8" />
                </div>
                {beyondRoutes.map((route) => (
                  <FlightCard key={`${route.origin}-${route.destination}`} route={route} />
                ))}
              </div>
            )}

            {/* Empty state */}
            {isEmpty && (
              <div className="text-center py-10 px-4">
                <p className="text-gray-400 dark:text-white/40 text-sm">No routes match your filters</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    setFilterPeriod('all');
                    setFilterRegion(null);
                    setFilterDayOfWeek(null);
                  }}
                >
                  Clear filters
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Tab row ───────────────────────────────────────────────────────────────────

function TabRow({
  sidebarTab,
  setSidebarTab,
  savedCount,
}: {
  sidebarTab: 'routes' | 'saved';
  setSidebarTab: (tab: 'routes' | 'saved') => void;
  savedCount: number;
}) {
  return (
    <div className="flex border-b border-gray-200 dark:border-white/8 flex-shrink-0">
      {([
        { id: 'routes' as const, label: 'Routes' },
        { id: 'saved' as const, label: `Saved${savedCount > 0 ? ` (${savedCount})` : ''}` },
      ]).map(({ id, label }) => (
        <button
          key={id}
          onClick={() => setSidebarTab(id)}
          className={[
            'flex-1 py-2.5 text-xs font-semibold transition-colors',
            sidebarTab === id
              ? 'text-frontier-green border-b-2 border-frontier-green'
              : 'text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/60',
          ].join(' ')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
