import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/appStore';
import { ViewMode } from '../../types';

export function Header() {
  const viewMode = useAppStore((s) => s.viewMode);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const navigate = useNavigate();

  const handleViewChange = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'calendar' && selectedAirport) {
      navigate(`/calendar/${selectedAirport}`);
    } else if (mode === 'map' && selectedAirport) {
      navigate(`/map/${selectedAirport}`);
    } else if (mode === 'map') {
      navigate('/map');
    }
  };

  return (
    <header className="flex-shrink-0 flex items-center gap-3 px-4 py-3 bg-white/95 dark:bg-frontier-navy/95 backdrop-blur-sm border-b border-gray-200 dark:border-white/10 z-20">
      {/* Logo */}
      <Link to="/map" className="flex items-center gap-2.5 flex-shrink-0 group">
        <div className="w-8 h-8 rounded-xl bg-frontier-green flex items-center justify-center group-hover:bg-frontier-green-light transition-colors">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </div>
        <div className="leading-none hidden sm:block">
          <div className="text-gray-900 dark:text-white font-extrabold text-base tracking-tight">FlyWild</div>
          <div className="text-gray-400 dark:text-white/30 text-[10px] font-medium tracking-wide">flywild.app</div>
        </div>
      </Link>

      {/* Spacer */}
      <div className="flex-1" />

      {/* View toggle — desktop only (mobile has bottom nav) */}
      <div className="hidden md:flex items-center bg-gray-100 dark:bg-frontier-navy-mid rounded-xl p-1 border border-gray-200 dark:border-white/8">
        {([
          { mode: 'map', icon: (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          )},
          { mode: 'calendar', icon: (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          )},
        ] as { mode: ViewMode; icon: React.ReactNode }[]).map(({ mode, icon }) => (
          <button
            key={mode}
            onClick={() => handleViewChange(mode)}
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all capitalize',
              viewMode === mode
                ? 'bg-frontier-green text-white shadow-sm'
                : 'text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white/80',
            ].join(' ')}
          >
            {icon}
            {mode}
          </button>
        ))}
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
      >
        {theme === 'light' ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )}
      </button>

      {/* GoWild badge — fixed URL */}
      <a
        href="https://www.flyfrontier.com/gowild-all-you-can-fly-pass/"
        target="_blank"
        rel="noopener noreferrer"
        className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-frontier-green/15 border border-frontier-green/30 text-frontier-green dark:text-frontier-green-light text-xs font-semibold hover:bg-frontier-green/25 transition-colors"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-frontier-green animate-pulse" />
        GoWild Pass
      </a>
    </header>
  );
}
