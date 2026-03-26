import { create } from 'zustand';
import { ViewMode, CalendarMode, FilterPeriod, SortOrder } from '../types';

type Theme = 'light' | 'dark';

function localDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface AppState {
  selectedAirport: string | null;
  hoveredAirport: string | null;
  viewMode: ViewMode;
  calendarMode: CalendarMode;
  filterPeriod: FilterPeriod;
  filterRegion: string | null;
  filterDayOfWeek: number | null;
  sortOrder: SortOrder;
  selectedDate: string;
  sidebarOpen: boolean;
  theme: Theme;
  savedDestinations: string[];
  bottomSheetOpen: boolean;
  sidebarTab: 'routes' | 'saved';

  setSelectedAirport: (code: string | null) => void;
  setHoveredAirport: (code: string | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setCalendarMode: (mode: CalendarMode) => void;
  setFilterPeriod: (period: FilterPeriod) => void;
  setFilterRegion: (region: string | null) => void;
  setFilterDayOfWeek: (day: number | null) => void;
  setSortOrder: (sort: SortOrder) => void;
  setSelectedDate: (date: string) => void;
  toggleSidebar: () => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleSaved: (code: string) => void;
  setBottomSheetOpen: (open: boolean) => void;
  setSidebarTab: (tab: 'routes' | 'saved') => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  selectedAirport: null,
  hoveredAirport: null,
  viewMode: 'map',
  calendarMode: 'week',
  filterPeriod: 'week',
  filterRegion: null,
  filterDayOfWeek: null,
  sortOrder: 'next',
  selectedDate: localDateString(),
  sidebarOpen: false,
  theme: loadFromStorage<Theme>('flywild_theme', 'light'),
  savedDestinations: loadFromStorage<string[]>('flywild_saved', []),
  bottomSheetOpen: false,
  sidebarTab: 'routes',

  setSelectedAirport: (code) => set({ selectedAirport: code }),
  setHoveredAirport: (code) => set({ hoveredAirport: code }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setCalendarMode: (mode) => set({ calendarMode: mode }),
  setFilterPeriod: (period) => set({ filterPeriod: period }),
  setFilterRegion: (region) => set({ filterRegion: region }),
  setFilterDayOfWeek: (day) => set({ filterDayOfWeek: day }),
  setSortOrder: (sort) => set({ sortOrder: sort }),
  setSelectedDate: (date) => set({ selectedDate: date }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setTheme: (theme) => {
    localStorage.setItem('flywild_theme', JSON.stringify(theme));
    set({ theme });
  },
  toggleTheme: () => {
    const next: Theme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('flywild_theme', JSON.stringify(next));
    set({ theme: next });
  },
  toggleSaved: (code) => {
    const saved = get().savedDestinations;
    const next = saved.includes(code)
      ? saved.filter((c) => c !== code)
      : [...saved, code];
    localStorage.setItem('flywild_saved', JSON.stringify(next));
    set({ savedDestinations: next });
  },
  setBottomSheetOpen: (open) => set({ bottomSheetOpen: open }),
  setSidebarTab: (tab) => set({ sidebarTab: tab }),
}));
