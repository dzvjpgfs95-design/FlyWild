import { Marker } from 'react-map-gl';
import { Airport } from '../../types';

interface AirportMarkerProps {
  airport: Airport;
  isSelected: boolean;
  isDestination: boolean;
  isHovered: boolean;
  availability: 'week' | 'month' | 'seasonal' | 'none';
  onClick: (code: string) => void;
  onMouseEnter: (code: string) => void;
  onMouseLeave: () => void;
}

// Frontier brand green — visible on both light-v11 and dark-v11 maps
const GREEN = '#00843D';
const AMBER = '#F59E0B';

export function AirportMarker({
  airport,
  isSelected,
  isDestination,
  isHovered,
  availability,
  onClick,
  onMouseEnter,
  onMouseLeave,
}: AirportMarkerProps) {
  // Color logic:
  // - selected departure → green
  // - destination this week → green
  // - destination this month → amber
  // - destination seasonal only → green (dimmed via opacity)
  // - unselected airport (clickable) → green (smaller, semi-transparent)
  const color =
    isSelected
      ? GREEN
      : availability === 'week'
      ? GREEN
      : availability === 'month'
      ? AMBER
      : availability === 'seasonal'
      ? GREEN
      : GREEN; // all unselected dots: bright green

  // Size: selected=18, destination hovered=14, destination=10, unselected=7 (up from 5)
  const size = isSelected ? 18 : isDestination ? (isHovered ? 14 : 10) : 7;

  // Unselected non-destination dots: semi-transparent but still visible
  const opacity = isSelected ? 1 : isDestination ? 1 : 0.55;

  // White stroke for contrast on both map styles
  const stroke = isSelected
    ? '0 0 0 2.5px #fff, 0 0 10px rgba(0,132,61,0.6)'
    : isDestination
    ? `0 0 0 2px #fff, 0 0 5px ${color}88`
    : '0 0 0 1.5px rgba(255,255,255,0.8)';

  return (
    <Marker
      longitude={airport.lng}
      latitude={airport.lat}
      anchor="center"
    >
      <div
        className="relative cursor-pointer flex items-center justify-center"
        style={{ width: size + 16, height: size + 16 }}
        onClick={() => onClick(airport.code)}
        onMouseEnter={() => onMouseEnter(airport.code)}
        onMouseLeave={onMouseLeave}
        title={`${airport.city} (${airport.code})`}
      >
        {/* Pulse ring for selected departure */}
        {isSelected && (
          <>
            <span
              className="absolute rounded-full animate-ping"
              style={{
                width: size + 14,
                height: size + 14,
                background: GREEN,
                opacity: 0.25,
              }}
            />
            <span
              className="absolute rounded-full"
              style={{
                width: size + 6,
                height: size + 6,
                background: GREEN,
                opacity: 0.18,
              }}
            />
          </>
        )}

        {/* Hover ring for destinations */}
        {isHovered && !isSelected && (
          <span
            className="absolute rounded-full transition-all duration-150"
            style={{
              width: size + 10,
              height: size + 10,
              background: color,
              opacity: 0.2,
            }}
          />
        )}

        {/* Main dot */}
        <span
          className="rounded-full transition-all duration-200"
          style={{
            width: size,
            height: size,
            background: color,
            opacity,
            boxShadow: stroke,
          }}
        />
      </div>
    </Marker>
  );
}
