import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { parseInputFromFile, parseInputFromArgs } from '../../src/index';
import { POICrawler } from '../../src/services/crawler';
import { GeometryService } from '../../src/services/geometry';
import { DatabaseService } from '../../src/database/db';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';

describe('POI crawler e2e flow', () => {
  let tempDir: string;
  let dbPath: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'poi-crawler-e2e-'));
    dbPath = path.join(tempDir, 'result.db');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('reads route input and persists crawled results in sqlite', async () => {
    const inputPath = path.join(tempDir, 'route.txt');
    fs.writeFileSync(
      inputPath,
      [
        'source=Origin City',
        'destination=Destination City',
        'waypoints=Waypoint A; Waypoint B',
      ].join('\n')
    );

    const routeInput = parseInputFromFile(inputPath);
    expect(routeInput).toEqual({
      source: 'Origin City',
      destination: 'Destination City',
      waypoints: ['Waypoint A', 'Waypoint B'],
    });

    const directions = {
      getRoutePolyline: async () => '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
    };

    const places = {
      getNearbyPlaces: async () => [
        {
          id: 'poi-1',
          displayName: { text: 'Coffee Spot' },
          formattedAddress: 'Main St',
          primaryType: 'cafe',
          location: { latitude: 38.5, longitude: -120.2 },
        },
      ],
    };

    const db = new DatabaseService(dbPath);
    const crawler = new POICrawler(directions as any, GeometryService, places as any, db);

    try {
      await crawler.run(
        routeInput.source,
        routeInput.destination,
        200,
        1,
        routeInput.waypoints
      );
    } finally {
      db.close();
    }

    const sqlite = new Database(dbPath, { readonly: true });
    const rows = sqlite.prepare('SELECT place_id, name, type FROM pois').all() as Array<{ place_id: string; name: string; type: string }>;
    sqlite.close();

    expect(rows).toEqual([
      { place_id: 'poi-1', name: 'Coffee Spot', type: 'cafe' },
    ]);
  });

  it('parses direct argument style input', () => {
    const routeInput = parseInputFromArgs({
      source: 'Origin City',
      destination: 'Destination City',
      waypoints: ['Waypoint A', 'Waypoint B'],
    });

    expect(routeInput).toEqual({
      source: 'Origin City',
      destination: 'Destination City',
      waypoints: ['Waypoint A', 'Waypoint B'],
    });
  });
});
