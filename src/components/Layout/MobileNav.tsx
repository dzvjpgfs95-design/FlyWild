import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/appStore';
import { ViewMode } from '../../types';

export function MobileNav() {
  const viewMode = useAppStore((s) => s.viewMode);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const sidebarTab = useAppStore((s) => s.sidebarTab);
  const setSidebarTab = useAppStore((s) => s.setSidebarTab);
  const bottomSheetOpen = useAppStore((s) => s.bottomSheetOpen);
  const setBottomSheetOpen = useAppStore((s) => s.setBottomSheetOpen);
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

  const tabs = [
    {
      id: 'map' as const,
      label: 'Map',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
      ),
    },
    {
      id: 'calendar' as ViewMode,
      label: 'Schedule',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      id: 'routes' as const,
      label: 'Routes',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
        </svg>
      ),
    },
    {
      id: 'saved' as const,
      label: 'Saved',
      icon: (active: boolean) => (
        <svg className="w-5 h-5" fill={active ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
    },
  ];

  return (
    <nav className="md:hidden flex-shrink-0 flex items-center border-t border-gray-200 dark:border-white/10 bg-white/95 dark:bg-frontier-navy/95 backdrop-blur-sm safe-area-bottom">
      {tabs.map((tab) => {
        let isActive = false;
        if (tab.id === 'map') isActive = viewMode === 'map' && !bottomSheetOpen;
        else if (tab.id === 'calendar') isActive = viewMode === 'calendar';
        else if (tab.id === 'routes') isActive = bottomSheetOpen && sidebarTab === 'routes';
        else if (tab.id === 'saved') isActive = bottomSheetOpen && sidebarTab === 'saved';

        return (
          <button
            key={tab.id}
            onClick={() => {
              if (tab.id === 'routes') {
                setSidebarTab('routes');
                setBottomSheetOpen(true);
              } else if (tab.id === 'saved') {
                setSidebarTab('saved');
                setBottomSheetOpen(true);
              } else {
                setBottomSheetOpen(false);
                handleViewChange(tab.id as ViewMode);
              }
            }}
            className={[
              'flex-1 flex flex-col items-center gap-1 min-h-[56px] py-2 transition-colors',
              isActive
                ? 'text-frontier-green'
                : 'text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/70',
            ].join(' ')}
          >
            {typeof tab.icon === 'function' ? tab.icon(isActive) : tab.icon}
            <span className="text-[10px] font-semibold">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
