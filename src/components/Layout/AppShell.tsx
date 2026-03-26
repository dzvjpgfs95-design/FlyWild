import { useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { AirportSearch } from '../Sidebar/AirportSearch';
import { DestinationList } from '../Sidebar/DestinationList';
import { WeekView } from '../Calendar/WeekView';
import { MonthView } from '../Calendar/MonthView';
import { RouteMap } from '../Map/RouteMap';
import { useAppStore } from '../../stores/appStore';
import { airports } from '../../data/airports';
import { Badge } from '../ui/Badge';

export function AppShell() {
  const { airportCode } = useParams<{ airportCode?: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const viewMode = useAppStore((s) => s.viewMode);
  const calendarMode = useAppStore((s) => s.calendarMode);
  const setCalendarMode = useAppStore((s) => s.setCalendarMode);
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const setSelectedAirport = useAppStore((s) => s.setSelectedAirport);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const theme = useAppStore((s) => s.theme);
  const bottomSheetOpen = useAppStore((s) => s.bottomSheetOpen);
  const setBottomSheetOpen = useAppStore((s) => s.setBottomSheetOpen);
  const setSidebarTab = useAppStore((s) => s.setSidebarTab);

  // Sync URL params → store on mount/change
  useEffect(() => {
    if (airportCode && airportCode !== selectedAirport) {
      setSelectedAirport(airportCode);
    }
    if (location.pathname.startsWith('/calendar')) {
      setViewMode('calendar');
    } else {
      setViewMode('map');
    }
  }, [airportCode, location.pathname]);

  // Sync store → URL when airport selected via UI
  useEffect(() => {
    if (!selectedAirport) return;
    const isCalendar = location.pathname.startsWith('/calendar');
    const target = isCalendar ? `/calendar/${selectedAirport}` : `/map/${selectedAirport}`;
    if (location.pathname !== target) {
      navigate(target, { replace: true });
    }
  }, [selectedAirport]);

  // Auto-open bottom sheet when airport is selected on mobile
  useEffect(() => {
    if (selectedAirport) {
      setBottomSheetOpen(true);
      setSidebarTab('routes');
    }
  }, [selectedAirport]);

  const selectedAirportObj = airports.find((a) => a.code === selectedAirport);
  const isCalendarView = viewMode === 'calendar';

  return (
    // Apply dark class to root for Tailwind dark mode
    <div className={`h-screen flex flex-col overflow-hidden ${theme === 'dark' ? 'dark' : ''}`}>
      <div className="h-full flex flex-col bg-white dark:bg-frontier-navy overflow-hidden">
        <Header />

        <div className="flex-1 flex min-h-0 relative">
          {/* ── Desktop Sidebar ── */}
          <aside
            className={[
              'hidden md:flex md:w-[400px] md:flex-shrink-0',
              'flex-col bg-white dark:bg-frontier-navy border-r border-gray-200 dark:border-white/8 z-10',
            ].join(' ')}
          >
            <SidebarContents
              isCalendarView={isCalendarView}
              calendarMode={calendarMode}
              setCalendarMode={setCalendarMode}
              selectedAirportObj={selectedAirportObj}
            />
          </aside>

          {/* ── Main content ── */}
          <main className="flex-1 min-w-0 relative">
            {isCalendarView ? (
              <div className="h-full flex flex-col bg-white dark:bg-frontier-navy">
                {/* Calendar header row */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-white/8 flex-shrink-0">
                  {selectedAirportObj && (
                    <div className="flex items-center gap-2">
                      <Badge variant="code">{selectedAirportObj.code}</Badge>
                      <span className="text-gray-500 dark:text-white/70 text-sm">{selectedAirportObj.city}</span>
                      <span className="text-gray-300 dark:text-white/30 text-sm">→ all destinations</span>
                    </div>
                  )}
                  <div className="ml-auto flex items-center bg-gray-100 dark:bg-frontier-navy-mid rounded-lg p-0.5 border border-gray-200 dark:border-white/8">
                    {([
                      { mode: 'week' as const, label: 'Week' },
                      { mode: 'month' as const, label: 'Month' },
                    ]).map(({ mode, label }) => (
                      <button
                        key={mode}
                        onClick={() => setCalendarMode(mode)}
                        className={[
                          'px-3 py-1 text-xs font-semibold rounded-md transition-all',
                          calendarMode === mode
                            ? 'bg-frontier-green text-white'
                            : 'text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white/80',
                        ].join(' ')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {calendarMode === 'week' ? <WeekView /> : <MonthView />}
              </div>
            ) : (
              <RouteMap />
            )}

            {/* ── Mobile bottom sheet ── */}
            <MobileBottomSheet
              selectedAirportObj={selectedAirportObj}
              isOpen={bottomSheetOpen}
              onToggle={() => setBottomSheetOpen(!bottomSheetOpen)}
            />
          </main>
        </div>

        <MobileNav />
      </div>
    </div>
  );
}

interface SidebarContentsProps {
  isCalendarView: boolean;
  calendarMode: 'week' | 'month';
  setCalendarMode: (mode: 'week' | 'month') => void;
  selectedAirportObj: (typeof airports)[0] | undefined;
}

function SidebarContents({ selectedAirportObj }: SidebarContentsProps) {
  return (
    <>
      {/* Search area */}
      <div className="px-4 pt-4 pb-3 space-y-3 border-b border-gray-200 dark:border-white/8 flex-shrink-0">
        <AirportSearch />
        <DatePickerBar />
        {selectedAirportObj && (
          <div className="flex items-center gap-2 px-1">
            <div className="w-1.5 h-1.5 rounded-full bg-frontier-green animate-pulse" />
            <span className="text-gray-500 dark:text-white/60 text-xs">
              Showing routes from{' '}
              <span className="text-gray-900 dark:text-white font-semibold">{selectedAirportObj.city}</span>
            </span>
          </div>
        )}
      </div>

      {/* Route list */}
      <DestinationList />

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-200 dark:border-white/8 flex-shrink-0">
        <div className="flex items-center gap-3 text-[10px] text-gray-300 dark:text-white/20">
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 rounded bg-frontier-green" /> This week
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 rounded bg-amber-500" /> This month
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 rounded bg-gray-300 dark:bg-white/20" /> Seasonal
          </span>
          <a
            href="https://flywild.app"
            className="ml-auto text-gray-300 dark:text-white/20 hover:text-gray-500 dark:hover:text-white/40 transition-colors"
          >
            flywild.app
          </a>
        </div>
      </div>
    </>
  );
}

interface MobileBottomSheetProps {
  selectedAirportObj: (typeof airports)[0] | undefined;
  isOpen: boolean;
  onToggle: () => void;
}

function DatePickerBar() {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);

  const today = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
  const maxDate = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 hover:border-gray-300 dark:hover:border-white/20 transition-colors">
        <svg className="w-3.5 h-3.5 text-gray-400 dark:text-white/30 flex-shrink-0 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <input
          type="date"
          value={selectedDate}
          min={today}
          max={maxDate}
          onChange={(e) => { if (e.target.value) setSelectedDate(e.target.value); }}
          className="flex-1 bg-transparent text-xs text-gray-700 dark:text-white/70 focus:outline-none cursor-pointer min-w-0"
        />
      </div>
      {selectedDate !== today && (
        <button
          onClick={() => setSelectedDate(today)}
          className="text-xs text-frontier-green hover:text-frontier-green-light font-semibold transition-colors flex-shrink-0 whitespace-nowrap"
        >
          Today
        </button>
      )}
    </div>
  );
}

function MobileBottomSheet({ selectedAirportObj, isOpen, onToggle }: MobileBottomSheetProps) {
  return (
    <div
      className={[
        'md:hidden absolute left-0 right-0 bottom-0 z-30',
        'bg-white dark:bg-frontier-navy-light rounded-t-2xl shadow-2xl',
        'transition-transform duration-300 ease-out',
        'flex flex-col',
        isOpen ? 'translate-y-0' : 'translate-y-[calc(100%-72px)]',
      ].join(' ')}
      style={{ maxHeight: 'calc(100% - 56px)' }}
    >
      {/* Drag handle / collapsed header */}
      <button
        className="flex-shrink-0 flex flex-col items-center pt-2.5 pb-2 w-full focus:outline-none"
        onClick={onToggle}
        aria-label={isOpen ? 'Collapse route list' : 'Expand route list'}
      >
        <div className="w-9 h-1 bg-gray-300 dark:bg-white/20 rounded-full" />
        {!isOpen && (
          <div className="flex items-center gap-2 mt-2 px-4">
            {selectedAirportObj ? (
              <>
                <span className="text-xs font-bold text-gray-900 dark:text-white">{selectedAirportObj.city}</span>
                <span className="text-xs text-gray-400 dark:text-white/40">· tap to see routes</span>
              </>
            ) : (
              <span className="text-xs text-gray-400 dark:text-white/40 font-medium">Tap to search airports</span>
            )}
          </div>
        )}
      </button>

      {/* Sheet content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 pt-1 pb-3 space-y-3 border-b border-gray-200 dark:border-white/8 flex-shrink-0">
          <AirportSearch />
          <DatePickerBar />
          {selectedAirportObj && (
            <div className="flex items-center gap-2 px-1">
              <div className="w-1.5 h-1.5 rounded-full bg-frontier-green animate-pulse" />
              <span className="text-gray-500 dark:text-white/60 text-xs">
                Routes from{' '}
                <span className="text-gray-900 dark:text-white font-semibold">{selectedAirportObj.city}</span>
              </span>
            </div>
          )}
        </div>
        <DestinationList />
      </div>
    </div>
  );
}
