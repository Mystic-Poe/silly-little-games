/**
 * Thin SQLite handle. Local-first: this DB is the source of truth and the app
 * works fully offline. The cloud is opt-in and only for share/export (step 7).
 *
 * Uses react-native-nitro-sqlite for synchronous queries (keeps the text
 * capture path instant — see notes.ts). Swap the driver here if you prefer
 * op-sqlite / react-native-sqlite-storage; nothing else imports the driver.
 */
import {open, type NitroSQLiteConnection} from 'react-native-nitro-sqlite';
import {CREATE_TABLES} from './schema';

let db: NitroSQLiteConnection | null = null;

export function getDb(): NitroSQLiteConnection {
  if (!db) {
    db = open({name: 'notes.sqlite'});
    db.execute('PRAGMA journal_mode = WAL;');
    db.execute('PRAGMA foreign_keys = ON;');
    for (const stmt of CREATE_TABLES) {
      db.execute(stmt);
    }
  }
  return db;
}

/** float32 array <-> BLOB helpers for the embedding column. */
export function vectorToBlob(vec: Float32Array): ArrayBuffer {
  // Copy into a fresh buffer so we never persist a view over a larger array.
  return vec.slice().buffer;
}

export function blobToVector(blob: ArrayBuffer): Float32Array {
  return new Float32Array(blob);
}
