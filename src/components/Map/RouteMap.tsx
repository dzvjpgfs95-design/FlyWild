import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapGL, { Layer, Popup, Source, MapRef } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { airports } from '../../data/airports';
import { useRoutes } from '../../hooks/useRoutes';
import { greatCircleArc } from '../../utils/geo';
import { useAppStore } from '../../stores/appStore';
import { AirportMarker } from './AirportMarker';
import { AirportPopup } from './AirportPopup';
import { Route } from '../../types';
import { isRouteOperatingThisWeek, isRouteOperatingThisMonth } from '../../data/scheduleUtils';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

// Arc color constants
const COLOR_WEEK = '#00875A';
const COLOR_MONTH = '#F59E0B';
const COLOR_SEASONAL = '#475569';

function NoTokenPlaceholder() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-frontier-navy">
      <div className="max-w-sm mx-auto p-8 bg-white dark:bg-frontier-navy-light border border-gray-200 dark:border-white/10 rounded-2xl text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-frontier-green/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-frontier-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
        </div>
        <div>
          <h2 className="text-gray-900 dark:text-white font-bold text-lg">Map token required</h2>
          <p className="text-gray-500 dark:text-white/60 text-sm mt-1">
            FlyWild uses Mapbox to render the interactive flight map.
          </p>
        </div>
        <ol className="text-left text-sm text-gray-600 dark:text-white/70 space-y-2 list-decimal list-inside">
          <li>
            Sign up for free at{' '}
            <a href="https://account.mapbox.com/auth/signup/" target="_blank" rel="noopener noreferrer" className="text-frontier-green underline hover:text-frontier-green-light">
              mapbox.com
            </a>
          </li>
          <li>Copy your <strong className="text-gray-900 dark:text-white">default public token</strong></li>
          <li>
            Create a <code className="bg-gray-100 dark:bg-white/10 px-1 rounded text-xs font-mono">.env</code> file in the project root
          </li>
          <li>
            Add: <code className="bg-gray-100 dark:bg-white/10 px-1 rounded text-xs font-mono break-all">VITE_MAPBOX_TOKEN=pk.eyJ…</code>
          </li>
          <li>Restart the dev server with <code className="bg-gray-100 dark:bg-white/10 px-1 rounded text-xs font-mono">npm run dev</code></li>
        </ol>
        <a
          href="https://account.mapbox.com/auth/signup/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-frontier-green hover:bg-frontier-green-light text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Get free Mapbox token
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </div>
    </div>
  );
}

export function RouteMap() {
  const mapRef = useRef<MapRef>(null);
  const selectedAirport = useAppStore((s) => s.selectedAirport);
  const hoveredAirport = useAppStore((s) => s.hoveredAirport);
  const theme = useAppStore((s) => s.theme);
  const setSelectedAirport = useAppStore((s) => s.setSelectedAirport);
  const setHoveredAirport = useAppStore((s) => s.setHoveredAirport);

  const [popupRoute, setPopupRoute] = useState<Route | null>(null);
  const [animStep, setAnimStep] = useState(0);
  const animRef = useRef<number | null>(null);

  // Use filtered routes (respects day-of-week, period, region filters)
  const { routes: destinationRoutes } = useRoutes();

  const mapStyle = theme === 'dark'
    ? 'mapbox://styles/mapbox/dark-v11'
    : 'mapbox://styles/mapbox/light-v11';

  // Animate arc drawing
  useEffect(() => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    setAnimStep(0);

    if (!selectedAirport) return;

    let step = 0;
    const maxSteps = 60;
    const tick = () => {
      step++;
      setAnimStep(step);
      if (step < maxSteps) {
        animRef.current = requestAnimationFrame(tick);
      }
    };
    animRef.current = requestAnimationFrame(tick);

    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [selectedAirport]);

  // Re-animate when filter changes
  useEffect(() => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    setAnimStep(0);
    if (!selectedAirport || destinationRoutes.length === 0) return;
    let step = 0;
    const maxSteps = 60;
    const tick = () => {
      step++;
      setAnimStep(step);
      if (step < maxSteps) animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => { if (animRef.current !== null) cancelAnimationFrame(animRef.current); };
  }, [destinationRoutes]);

  const destinationCodes = useMemo(
    () => new Set(destinationRoutes.map((r) => r.destination)),
    [destinationRoutes]
  );

  const routesByDest = useMemo(() => {
    const map = new Map<string, Route>();
    for (const r of destinationRoutes) {
      map.set(r.destination, r);
    }
    return map;
  }, [destinationRoutes]);

  // GeoJSON for arcs
  const arcGeoJSON = useMemo(() => {
    if (!selectedAirport || animStep === 0) {
      return { type: 'FeatureCollection' as const, features: [] };
    }

    const origin = airports.find((a) => a.code === selectedAirport);
    if (!origin) return { type: 'FeatureCollection' as const, features: [] };

    const progress = Math.min(animStep / 60, 1);
    const stepsToShow = Math.max(2, Math.round(progress * 64));

    const features = destinationRoutes.map((route) => {
      const dest = airports.find((a) => a.code === route.destination);
      if (!dest) return null;

      const allPoints = greatCircleArc(
        [origin.lng, origin.lat],
        [dest.lng, dest.lat],
        64
      );
      const visiblePoints = allPoints.slice(0, stepsToShow + 1);

      const thisWeek = isRouteOperatingThisWeek(route);
      const thisMonth = isRouteOperatingThisMonth(route);
      const color = thisWeek ? COLOR_WEEK : thisMonth ? COLOR_MONTH : COLOR_SEASONAL;

      return {
        type: 'Feature' as const,
        properties: { color, destination: route.destination },
        geometry: {
          type: 'LineString' as const,
          coordinates: visiblePoints,
        },
      };
    }).filter((f): f is NonNullable<typeof f> => f !== null);

    return { type: 'FeatureCollection' as const, features };
  }, [selectedAirport, destinationRoutes, animStep]);

  // Fit map to show origin + all destinations
  useEffect(() => {
    if (!selectedAirport || !mapRef.current) return;
    const origin = airports.find((a) => a.code === selectedAirport);
    if (!origin) return;

    const points = [origin, ...destinationRoutes
      .map((r) => airports.find((a) => a.code === r.destination))
      .filter(Boolean)] as typeof airports;

    if (points.length < 2) return;

    const lngs = points.map((p) => p.lng);
    const lats = points.map((p) => p.lat);

    mapRef.current.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: { top: 80, bottom: 80, left: 440, right: 80 }, duration: 1200, maxZoom: 5 }
    );
  }, [selectedAirport, destinationRoutes]);

  // Dynamic popup anchor based on marker screen position
  const popupAnchor = useMemo((): 'top' | 'bottom' => {
    if (!popupRoute || !mapRef.current) return 'bottom';
    const dest = airports.find((a) => a.code === popupRoute.destination);
    if (!dest) return 'bottom';
    try {
      const point = mapRef.current.project([dest.lng, dest.lat]);
      const mapHeight = mapRef.current.getContainer().clientHeight;
      return point.y < mapHeight * 0.45 ? 'top' : 'bottom';
    } catch {
      return 'bottom';
    }
  }, [popupRoute]);

  const handleMarkerClick = useCallback((code: string) => {
    if (code === selectedAirport) {
      setSelectedAirport(null);
      setPopupRoute(null);
      return;
    }
    // If clicking a destination, show popup
    if (destinationCodes.has(code)) {
      const route = routesByDest.get(code);
      if (route) setPopupRoute(route);
    } else {
      setSelectedAirport(code);
      setPopupRoute(null);
    }
  }, [selectedAirport, destinationCodes, routesByDest, setSelectedAirport]);

  const handleMarkerEnter = useCallback((code: string) => {
    setHoveredAirport(code);
  }, [setHoveredAirport]);

  const handleMarkerLeave = useCallback(() => {
    setHoveredAirport(null);
  }, [setHoveredAirport]);

  if (!MAPBOX_TOKEN) {
    return <NoTokenPlaceholder />;
  }

  // Hover tooltip — any airport except the selected departure and the one with the click popup open
  const hoverTooltipAirport = hoveredAirport && hoveredAirport !== selectedAirport && hoveredAirport !== popupRoute?.destination
    ? airports.find((a) => a.code === hoveredAirport)
    : null;

  return (
    <MapGL
      ref={mapRef}
      mapboxAccessToken={MAPBOX_TOKEN}
      initialViewState={{
        longitude: -98,
        latitude: 38,
        zoom: 3.8,
      }}
      style={{ width: '100%', height: '100%' }}
      mapStyle={mapStyle}
      reuseMaps
    >
      {/* Arc lines */}
      {selectedAirport && (
        <Source id="arcs" type="geojson" data={arcGeoJSON}>
          {/* Glow layer */}
          <Layer
            id="arcs-glow"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': 6,
              'line-opacity': 0.15,
              'line-blur': 4,
            }}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          />
          {/* Main line */}
          <Layer
            id="arcs-line"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': 1.5,
              'line-opacity': 0.85,
            }}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          />
        </Source>
      )}

      {/* Airport markers */}
      {airports.map((airport) => {
        const isSelected = airport.code === selectedAirport;
        const isDestination = destinationCodes.has(airport.code);
        const isHovered = airport.code === hoveredAirport;

        if (!isSelected && !isDestination && selectedAirport) return null;

        const route = routesByDest.get(airport.code);
        let availability: 'week' | 'month' | 'seasonal' | 'none' = 'none';
        if (route) {
          if (isRouteOperatingThisWeek(route)) availability = 'week';
          else if (isRouteOperatingThisMonth(route)) availability = 'month';
          else availability = 'seasonal';
        }

        return (
          <AirportMarker
            key={airport.code}
            airport={airport}
            isSelected={isSelected}
            isDestination={isDestination}
            isHovered={isHovered}
            availability={availability}
            onClick={handleMarkerClick}
            onMouseEnter={handleMarkerEnter}
            onMouseLeave={handleMarkerLeave}
          />
        );
      })}

      {/* Hover tooltip — shows on mouseenter without click */}
      {hoverTooltipAirport && (
        <Popup
          longitude={hoverTooltipAirport.lng}
          latitude={hoverTooltipAirport.lat}
          anchor="top"
          offset={12}
          closeButton={false}
          closeOnClick={false}
          className="flywild-hover-tooltip"
        >
          <div className="bg-gray-900 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shadow-xl pointer-events-none">
            {hoverTooltipAirport.code} · {hoverTooltipAirport.city}
          </div>
        </Popup>
      )}

      {/* Destination popup — shown on click */}
      {popupRoute && (() => {
        const dest = airports.find((a) => a.code === popupRoute.destination);
        if (!dest) return null;
        return (
          <AirportPopup
            airport={dest}
            route={popupRoute}
            onClose={() => setPopupRoute(null)}
            anchor={popupAnchor}
          />
        );
      })()}
    </MapGL>
  );
}
