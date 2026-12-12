// Banco SQLite embutido no Node (node:sqlite): nada para instalar.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export function abrirBanco(dir) {
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(join(dir, 'linguas.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS pacotes (
      id TEXT PRIMARY KEY,
      idioma TEXT NOT NULL,
      titulo TEXT NOT NULL,
      json TEXT,
      importado_em INTEGER NOT NULL,
      removido_em INTEGER,
      at INTEGER NOT NULL
    );
  `);
  return db;
}

export function kvGet(db, k, fallback = null) {
  const r = db.prepare('SELECT v FROM kv WHERE k = ?').get(k);
  if (!r) return fallback;
  try {
    return JSON.parse(r.v);
  } catch {
    return fallback;
  }
}

export function kvSet(db, k, v) {
  db.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').run(k, JSON.stringify(v));
}
