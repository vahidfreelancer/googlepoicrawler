# Google POI Crawler

A TypeScript CLI project that crawls Points of Interest (POIs) along a Google Maps route.

The crawler:

- Gets a route from **source -> destination** (with optional ordered waypoints) using Google Directions API.
- Decodes the route geometry in **WGS84** coordinates.
- Samples points along the route (configurable).
- Searches nearby places around each sampled point (default radius: **200m**) using Google Places API.
- Deduplicates POIs by `place_id`.
- Persists results in a SQLite database.

## Features

- CLI input by direct arguments or input file.
- Optional waypoints in route order.
- Configurable search radius and sampling ratio.
- Rate-limited place search requests (Bottleneck) with retry/backoff on quota errors.
- SQLite output with required evaluation fields plus raw JSON metadata.
- Integration and end-to-end tests.

## Tech Stack

- Node.js + TypeScript
- `@googlemaps/google-maps-services-js`
- `@mapbox/polyline`
- `@turf/turf`
- `better-sqlite3`
- `yargs`
- `dotenv`
- `eslint`
- `vitest`

## Prerequisites

- Node.js 18+
- pnpm
- A Google API key with access to:
  - Directions API
  - Places API (New)

## Project Structure

```text
src/
  index.ts                 # CLI entry
  services/
    crawler.ts             # POI crawler entry-point
    directions.ts          # Directions API route polyline fetch
    geometry.ts            # polyline decode + route sampling
    places.ts              # Nearby Search + rate limiting/retry
  database/
    db.ts
  types/
    index.ts               # Shared TypeScript interfaces
  utils/
    logger.ts
tests/
  integration/
  e2e/
```

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Configure environment variables:

```bash
cp .env.example .env
```

Set your API key in `.env`:

```env
GOOGLE_API_KEY=your_google_api_key
```

## Usage

Run in development mode:

```bash
pnpm dev --source "Tehran" --destination "Karaj"
```

Build and run:

```bash
pnpm build
pnpm start --source "Tehran" --destination "Karaj"
```

### CLI Arguments

```
--version         Show version number                                         [boolean]
--help            Show help                                                   [boolean]
--source          Source location                                              [string]
--destination     Destination location                                         [string]
--waypoints       Waypoints (semicolon-separated)                              [string]
--file            Input file path                                              [string]
--radius          Nearby search radius in meters                [number] [default: 200]
--sampling-ratio  Sampling interval ratio of radius (0-1)       [number] [default: 0.6]
--output          SQLite Output database file path     [string] [default: "results.db"]
```

### Example (with waypoints)

```bash
pnpm dev \
  --source "Ponte Trebbia, Piacenza, Italy" \
  --destination "Caserma, Piacenza, Italy" \
  --waypoints "San Nicolo, Piacenza, Italy; San Nicolo a Trebbia, Piacenza, Italy" \
  --radius 200 \
  --sampling-ratio 0.6 \
  --output results.db
```

### Input File Mode

You can provide route input via a text file and pass it with `--file`.

Example file (`route.txt`):

```txt
source=Ponte Trebbia, Piacenza, Italy
destination=Caserma, Piacenza, Italy
waypoints=San Nicolo, Piacenza, Italy; San Nicolo a Trebbia, Piacenza, Italy
```

Run:

```bash
pnpm dev --file route.txt --output results.db
```

## Output

Results are stored in a SQLite database (`results.db` by default), table: `pois`.

### Database Schema

- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `place_id` (TEXT UNIQUE NOT NULL)
- `name` (TEXT)
- `address` (TEXT)
- `type` (TEXT)
- `latitude` (REAL)
- `longitude` (REAL)
- `telephone` (TEXT)
- `business_hours` (TEXT)
- `extra_data` (TEXT, full place object JSON)

## Tests

Run all tests:

```bash
pnpm test
```

## Notes & Tradeoffs

- Waypoints are sent as-is and **not optimized** (`optimize: false`) intentionally to preserve input order.
- The Places Nearby API limits results to 60 per location via pagination. In dense areas (like a city center), the result list may be truncated, causing some POIs to be missed. Adding support for Place _"type"_ filters could help mitigate this issue.
- If sampling interval is too large relative to radius, you may miss POIs between sample points. A good starting point is ratio = 0.5–0.7.
- If sampling interval is too small relative to radius, you may have too many requests. There is a rate limiting to avoid hitting per-second query limits but still be cautious.
