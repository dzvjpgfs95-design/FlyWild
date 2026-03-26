import { useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import { airports } from '../data/airports';
import { Airport } from '../types';

const fuse = new Fuse<Airport>(airports, {
  keys: [
    { name: 'code', weight: 0.5 },
    { name: 'city', weight: 0.3 },
    { name: 'name', weight: 0.15 },
    { name: 'state', weight: 0.05 },
  ],
  threshold: 0.35,
  includeScore: true,
  minMatchCharLength: 1,
});

export function useAirportSearch() {
  const [query, setQuery] = useState('');

  const results = useMemo<Airport[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return airports.slice(0, 10);

    return fuse
      .search(trimmed)
      .sort((a, b) => (a.score ?? 1) - (b.score ?? 1))
      .map((r) => r.item)
      .slice(0, 12);
  }, [query]);

  return { query, setQuery, results };
}
