import Database from 'better-sqlite3';
import { POI } from '../types';

export class DatabaseService {
  private db: Database.Database;

  constructor(dbPath: string = 'results.db') {
    this.db = new Database(dbPath);
    this.init();
  }

  private init (): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS pois (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        place_id TEXT UNIQUE NOT NULL,
        name TEXT,
        address TEXT,
        type TEXT,
        latitude REAL,
        longitude REAL,
        telephone TEXT,
        business_hours TEXT,
        extra_data TEXT
      )
    `);
  }

  async insertPOI (poi: POI): Promise<void> {
    const stmt = this.db.prepare(`
        INSERT OR IGNORE INTO pois 
        (place_id, name, address, type, latitude, longitude, telephone, business_hours, extra_data)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

    stmt.run(
      [
        poi.place_id,
        poi.name,
        poi.address,
        poi.type,
        poi.latitude,
        poi.longitude,
        poi.telephone,
        poi.business_hours,
        poi.extra_data
      ],
    );
  }

  close (): void {
    this.db.close();
  }
}
