import { DatabaseSync } from 'node:sqlite';

/**
 * Ouvre (ou crée) la base SQLite et applique le schéma.
 * path = ':memory:' pour une base éphémère (tests e2e).
 */
export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS products (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      stock       INTEGER NOT NULL CHECK (stock >= 0)
    );
    CREATE TABLE IF NOT EXISTS carts (
      id   TEXT PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id   TEXT PRIMARY KEY,
      data TEXT NOT NULL
    );
  `);
  return db;
}
