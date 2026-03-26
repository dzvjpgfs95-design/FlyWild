import { useState, useEffect } from 'react';
import { airports } from '../data/airports';
import { findNearestAirport } from '../utils/geo';
import { Airport } from '../types';

type GeolocationStatus = 'idle' | 'loading' | 'success' | 'error';

interface GeolocationState {
  nearestAirport: Airport | null;
  status: GeolocationStatus;
  error: string | null;
  locate: () => void;
}

export function useGeolocation(): GeolocationState {
  const [nearestAirport, setNearestAirport] = useState<Airport | null>(null);
  const [status, setStatus] = useState<GeolocationStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [triggered, setTriggered] = useState(false);

  const locate = () => setTriggered(true);

  useEffect(() => {
    if (!triggered) return;

    if (!navigator.geolocation) {
      setStatus('error');
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setStatus('loading');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const nearest = findNearestAirport(latitude, longitude, airports);
        setNearestAirport(nearest);
        setStatus('success');
      },
      (err) => {
        setStatus('error');
        setError(err.message ?? 'Could not get your location.');
      },
      { timeout: 8000, maximumAge: 60_000 }
    );
  }, [triggered]);

  return { nearestAirport, status, error, locate };
}
