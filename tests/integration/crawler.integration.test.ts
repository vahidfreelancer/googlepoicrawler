import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { POICrawler } from '../../src/services/crawler';
import { DatabaseService } from '../../src/database/db';
import type { SampledPoint } from '../../src/types';
import { Logger } from '../../src/utils/logger';

describe('POICrawler integration', () => {
  let dbPath: string;
  let db: DatabaseService;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `poi-crawler-int-${Date.now()}-${Math.random()}.db`);
    db = new DatabaseService(dbPath);
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('stores unique POIs across sampled points', async () => {
    const mockPolyline = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';
    const sampledPoints: SampledPoint[] = [
      { lat: 38.5, lng: -120.2, distance: 0 },
      { lat: 40.7, lng: -120.95, distance: 120 },
    ];

    const poiA = {
      id: 'poi-a',
      displayName: { text: 'A' },
      formattedAddress: 'Addr A',
      primaryType: 'restaurant',
      location: { latitude: 38.5, longitude: -120.2 },
    };

    const poiB = {
      id: 'poi-b',
      displayName: { text: 'B' },
      formattedAddress: 'Addr B',
      primaryType: 'cafe',
      location: { latitude: 40.7, longitude: -120.95 },
    };

    const directions = {
      getRoutePolyline: async () => mockPolyline,
    };

    const geometry = {
      decodePolyline: () => [[-120.2, 38.5], [-120.95, 40.7]],
      samplePointsAlongRoute: () => sampledPoints,
    };

    const places = {
      getNearbyPlaces: async (lat: number) => {
        if (lat === 38.5) return [poiA, poiB];
        return [poiA];
      },
    };

    const crawler = new POICrawler(
      directions as any,
      geometry as any,
      places as any,
      db
    );

    await crawler.run('A', 'B', 200, 0.6, ['C']);

    const sqlite = new Database(dbPath, { readonly: true });
    const rows = sqlite.prepare('SELECT place_id, name FROM pois ORDER BY place_id').all() as Array<{ place_id: string; name: string }>;
    sqlite.close();

    expect(rows).toEqual([
      { place_id: 'poi-a', name: 'A' },
      { place_id: 'poi-b', name: 'B' },
    ]);
  });

  it('finishes cleanly when no POIs are found', async () => {
    const sampledPoints: SampledPoint[] = [
      { lat: 38.5, lng: -120.2, distance: 0 },
      { lat: 40.7, lng: -120.95, distance: 120 },
    ];
    const successSpy = vi.spyOn(Logger, 'success').mockImplementation(() => {});

    const crawler = new POICrawler(
      { getRoutePolyline: async () => '_p~iF~ps|U_ulLnnqC_mqNvxq`@' } as any,
      {
        decodePolyline: () => [[-120.2, 38.5], [-120.95, 40.7]],
        samplePointsAlongRoute: () => sampledPoints,
      } as any,
      { getNearbyPlaces: async () => [] } as any,
      db
    );

    await crawler.run('A', 'B', 200, 0.6);

    const sqlite = new Database(dbPath, { readonly: true });
    const countRow = sqlite.prepare('SELECT COUNT(*) as count FROM pois').get() as { count: number };
    sqlite.close();

    expect(countRow.count).toBe(0);
    expect(successSpy).toHaveBeenCalledWith('Completed POI crawling. Found 0 unique POIs');
    successSpy.mockRestore();
  });

  it('returns without crashing when no route polyline is returned', async () => {
    const warnSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => {});

    const crawler = new POICrawler(
      { getRoutePolyline: async () => '' } as any,
      {
        decodePolyline: () => [],
        samplePointsAlongRoute: () => [],
      } as any,
      { getNearbyPlaces: async () => [] } as any,
      db
    );

    await crawler.run('A', 'B', 200, 0.6);

    const sqlite = new Database(dbPath, { readonly: true });
    const countRow = sqlite.prepare('SELECT COUNT(*) as count FROM pois').get() as { count: number };
    sqlite.close();

    expect(countRow.count).toBe(0);
    expect(warnSpy).toHaveBeenCalledWith('No route polyline returned by directions service');
    warnSpy.mockRestore();
  });
});
