import { useAppStore } from '../../stores/appStore';
import { airports } from '../../data/airports';
import { routes as allRoutes } from '../../data/routes';
import { FlightCard } from './FlightCard';

export function SavedList() {
  const savedDestinations = useAppStore((s) => s.savedDestinations);
  const selectedAirport = useAppStore((s) => s.selectedAirport);

  if (savedDestinations.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
        <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-frontier-green/10 flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400 dark:text-frontier-green/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </div>
        <p className="text-gray-600 dark:text-white/60 text-sm font-medium">No saved destinations</p>
        <p className="text-gray-400 dark:text-white/30 text-xs mt-1">Tap the heart on any route card to save it</p>
      </div>
    );
  }

  // Find routes from the selected airport to saved destinations
  const savedRoutes = selectedAirport
    ? allRoutes.filter(
        (r) => r.origin === selectedAirport && savedDestinations.includes(r.destination)
      )
    : [];

  // Also show saved destinations that don't have a route from current airport
  const savedAirportsWithoutRoute = savedDestinations.filter(
    (code) => !savedRoutes.some((r) => r.destination === code)
  );

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
      {!selectedAirport && (
        <p className="text-gray-400 dark:text-white/40 text-xs px-1 mb-3">
          Select a departure airport to see booking options for saved destinations.
        </p>
      )}

      {savedRoutes.map((route) => (
        <FlightCard key={`${route.origin}-${route.destination}`} route={route} />
      ))}

      {savedAirportsWithoutRoute.length > 0 && (
        <>
          {savedRoutes.length > 0 && (
            <p className="text-gray-400 dark:text-white/30 text-xs px-1 pt-2">
              No route from current airport:
            </p>
          )}
          {savedAirportsWithoutRoute.map((code) => {
            const airport = airports.find((a) => a.code === code);
            if (!airport) return null;
            return (
              <div
                key={code}
                className="bg-gray-50 dark:bg-frontier-navy-light border border-gray-200 dark:border-white/8 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-gray-900 dark:text-white font-semibold text-sm">{airport.city}</p>
                  <p className="text-gray-500 dark:text-white/40 text-xs">{airport.code} · {airport.name}</p>
                </div>
                <button
                  onClick={() => useAppStore.getState().toggleSaved(code)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-red-400 hover:text-red-500 transition-colors"
                  title="Remove from saved"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                </button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
