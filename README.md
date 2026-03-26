# FlyWild — Discover GoWild Flights

**[flywild.app](https://flywild.app)** — An interactive route explorer for Frontier Airlines GoWild pass holders.

Pick any Frontier departure airport and instantly see every destination you can fly, with color-coded availability (this week / this month / seasonal), an animated great-circle route map, and direct Frontier booking links.

---

## Features

- Interactive Mapbox dark map with animated great-circle arcs
- Arc color coding: green (this week), amber (this month), gray (seasonal)
- Fuzzy airport search (Fuse.js) with keyboard navigation
- "Use my location" geolocation → nearest Frontier airport
- Sidebar destination list with filters: period, region, day-of-week, sort
- Week view calendar: 7-column grid with per-day booking links
- Month view calendar: compact day-by-day operating pattern
- Deep-link to Frontier booking for any route+date
- URL-driven routing: `/map/:airportCode`, `/calendar/:airportCode`
- Fully responsive: sidebar on desktop, bottom sheet + bottom nav on mobile
- Handles missing Mapbox token gracefully with setup instructions

---

## Quick Start

### 1. Install dependencies

```bash
cd "Fronteir Flights Gowild APP"
npm install
```

### 2. Get a Mapbox token

1. Sign up free at [mapbox.com](https://account.mapbox.com/auth/signup/)
2. Copy your **default public token** from the dashboard

### 3. Set up environment

```bash
cp .env.example .env
# Edit .env and paste your token:
# VITE_MAPBOX_TOKEN=pk.eyJ1IjoiL...
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Build for Production

```bash
npm run build
npm run preview
```

The output is in `dist/`. Deploy to any static host (Vercel, Netlify, Cloudflare Pages, etc.).

### Vercel

```bash
npx vercel --prod
```

Add `VITE_MAPBOX_TOKEN` as an environment variable in your Vercel project settings.

---

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_MAPBOX_TOKEN` | Mapbox public token (starts with `pk.`) |

---

## Project Structure

```
src/
├── types/          # TypeScript interfaces (Airport, Route, etc.)
├── data/
│   ├── airports.ts       # All 120+ Frontier airports with coords
│   ├── routes.ts         # 700+ bidirectional route pairs
│   └── scheduleUtils.ts  # Filter/query helpers
├── utils/
│   ├── geo.ts            # Great-circle arc, Haversine distance
│   └── booking.ts        # Frontier booking deep-link generator
├── stores/
│   └── appStore.ts       # Zustand global state
├── hooks/
│   ├── useAirportSearch.ts   # Fuse.js fuzzy search
│   ├── useRoutes.ts          # TanStack Query + filter logic
│   └── useGeolocation.ts     # Browser geolocation
├── components/
│   ├── Map/
│   │   ├── RouteMap.tsx       # Main Mapbox map + arc layers
│   │   ├── AirportMarker.tsx  # Custom pulsing markers
│   │   └── AirportPopup.tsx   # Hover/click popup
│   ├── Sidebar/
│   │   ├── AirportSearch.tsx  # Fuzzy search input
│   │   ├── DestinationList.tsx # Filtered route cards + controls
│   │   └── FlightCard.tsx     # Individual route card
│   ├── Calendar/
│   │   ├── WeekView.tsx       # 7-day schedule grid
│   │   └── MonthView.tsx      # Monthly operating pattern
│   ├── Layout/
│   │   ├── AppShell.tsx       # Main layout + URL sync
│   │   ├── Header.tsx         # Top bar
│   │   └── MobileNav.tsx      # Bottom tab bar
│   └── ui/
│       ├── Button.tsx          # Reusable button
│       └── Badge.tsx           # Airport code & status badges
└── App.tsx           # Router + QueryClient setup
```

---

## Updating Route Data

Routes are defined in `src/data/routes.ts` as a static TypeScript array. To update:

1. Add/remove entries in `airports.ts` first
2. Add bidirectional route pairs in `routes.ts` using the `pair()` helper:
   ```typescript
   ...pair('DEN', 'XYZ', [1,3,5], 120),
   // Creates both DEN→XYZ and XYZ→DEN
   ```
3. For seasonal routes add the seasonal flag:
   ```typescript
   ...pair('DEN', 'EGE', [1,3,5], 55, true, '11-15', '04-15'),
   ```

Days of week: `0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat`

Duration is in minutes.

---

## Tech Stack

| Library | Purpose |
|---|---|
| React 18 + TypeScript | UI framework |
| Vite 5 | Build tool |
| Tailwind CSS 3 | Styling |
| react-map-gl + mapbox-gl | Interactive map |
| Zustand | Global state |
| TanStack Query v5 | Data fetching/caching |
| React Router v6 | URL routing |
| Fuse.js | Fuzzy search |

---

## License

MIT — built for the GoWild pass community.

Not affiliated with Frontier Airlines. Always verify schedules at [flyfrontier.com](https://www.flyfrontier.com).
