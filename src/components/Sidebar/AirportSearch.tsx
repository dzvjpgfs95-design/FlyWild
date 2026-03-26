import { useRef, useState, useCallback, useEffect } from 'react';
import { useAirportSearch } from '../../hooks/useAirportSearch';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useAppStore } from '../../stores/appStore';
import { Airport } from '../../types';

interface AirportSearchProps {
  compact?: boolean;
}

export function AirportSearch({ compact = false }: AirportSearchProps) {
  const { query, setQuery, results } = useAirportSearch();
  const setSelectedAirport = useAppStore((s) => s.setSelectedAirport);
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const { nearestAirport, status: geoStatus, locate } = useGeolocation();

  const selectedAirportObj = results.find((a) => a.code === selectedAirport) ?? null;

  // Auto-select nearest airport from geolocation
  useEffect(() => {
    if (geoStatus === 'success' && nearestAirport) {
      setSelectedAirport(nearestAirport.code);
      setQuery('');
      setOpen(false);
    }
  }, [geoStatus, nearestAirport, setSelectedAirport, setQuery]);

  const handleSelect = useCallback((airport: Airport) => {
    setSelectedAirport(airport.code);
    setQuery('');
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  }, [setSelectedAirport, setQuery]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const displayValue = selectedAirportObj
    ? `${selectedAirportObj.city} (${selectedAirportObj.code})`
    : query;

  return (
    <div className={`relative ${compact ? '' : 'w-full'}`}>
      <div className="relative flex items-center gap-2">
        {/* Search input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <svg className="w-4 h-4 text-gray-400 dark:text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            ref={inputRef}
            type="text"
            value={open ? query : displayValue}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => {
              setOpen(true);
              if (selectedAirport) setQuery('');
            }}
            onBlur={() => {
              setTimeout(() => setOpen(false), 150);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search departure airport…"
            className={[
              'w-full pl-9 pr-4 bg-gray-100 dark:bg-frontier-navy-mid border border-gray-200 dark:border-white/10',
              'text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30',
              'focus:outline-none focus:border-frontier-green/60 focus:ring-1 focus:ring-frontier-green/30',
              'transition-colors text-sm rounded-xl',
              compact ? 'py-2' : 'py-2.5',
            ].join(' ')}
          />
          {selectedAirport && (
            <button
              onClick={() => {
                setSelectedAirport(null);
                setQuery('');
                setOpen(false);
              }}
              className="absolute inset-y-0 right-2 flex items-center px-1 text-gray-400 dark:text-white/30 hover:text-gray-600 dark:hover:text-white/60 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Locate me */}
        <button
          onClick={locate}
          title="Use my location"
          disabled={geoStatus === 'loading'}
          className="flex-shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center bg-gray-100 dark:bg-frontier-navy-mid border border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/50 hover:text-frontier-green hover:border-frontier-green/40 rounded-xl transition-colors disabled:opacity-40"
        >
          {geoStatus === 'loading' ? (
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          )}
        </button>
      </div>

      {/* Dropdown */}
      {open && results.length > 0 && (
        <ul
          ref={listRef}
          className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-frontier-navy-light border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden shadow-2xl max-h-72 overflow-y-auto"
        >
          {results.map((airport, idx) => (
            <li key={airport.code}>
              <button
                onMouseDown={() => handleSelect(airport)}
                className={[
                  'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
                  idx === activeIndex
                    ? 'bg-frontier-green/20 text-gray-900 dark:text-white'
                    : 'hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-white/80',
                ].join(' ')}
              >
                <span className="font-mono text-xs font-semibold text-frontier-green dark:text-frontier-green-light bg-gray-100 dark:bg-frontier-navy-mid px-2 py-0.5 rounded border border-frontier-green/20 flex-shrink-0 w-10 text-center">
                  {airport.code}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate text-gray-900 dark:text-white">{airport.city}</div>
                  <div className="text-xs text-gray-400 dark:text-white/40 truncate">{airport.state}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
