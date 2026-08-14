import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

/**
 * node:sqlite ships with Node itself (>= 22.5), so there is no native module to
 * compile and `npm install` can never fail on node-gyp.
 */
export const db = new DatabaseSync(process.env.DB_FILE || path.join(dataDir, 'ifactory.db'));

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/** Schema is created on every boot with IF NOT EXISTS, so a fresh clone just works. */
export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'operator',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS machines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      product_line TEXT NOT NULL,
      type TEXT NOT NULL,
      location TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'idle',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS telemetry (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      machine_id INTEGER NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
      status TEXT NOT NULL,
      cycle_time_s REAL NOT NULL,
      units_produced INTEGER NOT NULL,
      temperature_c REAL NOT NULL,
      battery_pct REAL
    );
    CREATE INDEX IF NOT EXISTS idx_telemetry_machine_time
      ON telemetry (machine_id, recorded_at DESC);

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      machine_id INTEGER NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
      severity TEXT NOT NULL,
      message TEXT NOT NULL,
      acknowledged INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_alerts_open ON alerts (acknowledged, created_at DESC);

    CREATE TABLE IF NOT EXISTS work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      product TEXT NOT NULL,
      machine_id INTEGER REFERENCES machines(id) ON DELETE SET NULL,
      quantity INTEGER NOT NULL,
      produced INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'planned',
      due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
