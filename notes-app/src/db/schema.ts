/**
 * SQLite schema. Embeddings are stored as a BLOB (raw little-endian float32)
 * on their own table — no vector DB, no sqlite-vec in v1 (see BUILD_ORDER.md).
 */

export const SCHEMA_VERSION = 1;

export const CREATE_TABLES = [
  `CREATE TABLE IF NOT EXISTS note (
     id                    TEXT PRIMARY KEY NOT NULL,
     kind                  TEXT NOT NULL CHECK (kind IN ('text', 'voice')),
     body                  TEXT NOT NULL DEFAULT '',
     summary               TEXT NOT NULL DEFAULT '',
     audio_path            TEXT,
     transcript_timestamps TEXT,            -- JSON array, null until transcribed
     color                 TEXT NOT NULL,
     created_at            INTEGER NOT NULL,
     updated_at            INTEGER NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS embedding (
     note_id TEXT PRIMARY KEY NOT NULL REFERENCES note(id) ON DELETE CASCADE,
     dim     INTEGER NOT NULL,
     vector  BLOB NOT NULL                  -- raw float32 little-endian
   );`,

  `CREATE TABLE IF NOT EXISTS canvas_position (
     note_id TEXT PRIMARY KEY NOT NULL REFERENCES note(id) ON DELETE CASCADE,
     x       REAL NOT NULL,
     y       REAL NOT NULL
   );`,

  // Plain-text search is a LIKE over these columns (step 2). One index helps
  // ordering the home grid; full-text search infra is deliberately not here.
  `CREATE INDEX IF NOT EXISTS idx_note_updated ON note(updated_at DESC);`,
] as const;
