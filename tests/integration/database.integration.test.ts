import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DatabaseService } from '../../src/database/db';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';

describe('DatabaseService integration', () => {
  let dbPath: string;
  let db: DatabaseService;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `poi-db-int-${Date.now()}-${Math.random()}.db`);
    db = new DatabaseService(dbPath);
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('creates schema and ignores duplicate place_id inserts', async () => {
    const poi = {
      place_id: 'place-1',
      name: 'My Place',
      address: 'Address 1',
      type: 'store',
      latitude: 1,
      longitude: 2,
      telephone: null,
      business_hours: null,
      extra_data: JSON.stringify({ any: 'value' }),
    };

    await db.insertPOI(poi);
    await db.insertPOI({ ...poi, name: 'Updated Name' });

    const sqlite = new Database(dbPath, { readonly: true });
    const countRow = sqlite.prepare('SELECT COUNT(*) as count FROM pois').get() as { count: number };
    const saved = sqlite.prepare('SELECT place_id, name FROM pois WHERE place_id = ?').get('place-1') as { place_id: string; name: string };
    sqlite.close();

    expect(countRow.count).toBe(1);
    expect(saved).toEqual({ place_id: 'place-1', name: 'My Place' });
  });
});
