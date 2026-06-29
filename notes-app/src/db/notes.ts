/**
 * Note CRUD + the single place ML enrichment is triggered.
 *
 * THERMAL RULE lives here: `saveNote` writes the row synchronously (so text
 * capture is instant and never blocks the UI) and then fires bursty,
 * fire-and-forget ML enrichment exactly ONCE. There is no always-on inference
 * anywhere else in the app.
 */
import {getDb, vectorToBlob, blobToVector} from './database';
import type {
  Note,
  NoteKind,
  Embedding,
  CanvasPosition,
  TranscriptTimestamp,
} from './types';
import {enrichNote} from '../native/MlInference';

const PALETTE = [
  '#ffd6a5',
  '#fdffb6',
  '#caffbf',
  '#9bf6ff',
  '#a0c4ff',
  '#bdb2ff',
  '#ffc6ff',
  '#ffadad',
];

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function pickColor(): string {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)]!;
}

interface NoteRow {
  id: string;
  kind: NoteKind;
  body: string;
  summary: string;
  audio_path: string | null;
  transcript_timestamps: string | null;
  color: string;
  created_at: number;
  updated_at: number;
}

function rowToNote(r: NoteRow): Note {
  return {
    id: r.id,
    kind: r.kind,
    body: r.body,
    summary: r.summary,
    audioPath: r.audio_path,
    transcriptTimestamps: r.transcript_timestamps
      ? (JSON.parse(r.transcript_timestamps) as TranscriptTimestamp[])
      : null,
    color: r.color,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export interface NewNoteInput {
  kind: NoteKind;
  body?: string;
  /** present for voice notes once the recording service has a file */
  audioPath?: string | null;
}

/**
 * Persist a note immediately and kick off enrichment in the background.
 * Returns the row as written (summary/embedding may still be empty — they
 * land a beat later and the UI re-reads). The caller never awaits ML.
 */
export function saveNote(input: NewNoteInput): Note {
  const db = getDb();
  const now = Date.now();
  const note: Note = {
    id: newId(),
    kind: input.kind,
    body: input.body ?? '',
    summary: '',
    audioPath: input.audioPath ?? null,
    transcriptTimestamps: null,
    color: pickColor(),
    createdAt: now,
    updatedAt: now,
  };

  db.execute(
    `INSERT INTO note
       (id, kind, body, summary, audio_path, transcript_timestamps, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      note.id,
      note.kind,
      note.body,
      note.summary,
      note.audioPath,
      null,
      note.color,
      note.createdAt,
      note.updatedAt,
    ],
  );

  // Bursty, once-per-save enrichment. Fire-and-forget; failures are non-fatal.
  // For voice notes this runs transcribe -> summary -> embed; for text notes
  // just summary -> embed. enrichNote writes results back via the updaters.
  enrichNote(note).catch(() => {
    /* enrichment is best-effort; the note is already saved and usable */
  });

  return note;
}

export function updateBody(id: string, body: string): void {
  getDb().execute('UPDATE note SET body = ?, updated_at = ? WHERE id = ?;', [
    body,
    Date.now(),
    id,
  ]);
}

export function setSummary(id: string, summary: string): void {
  getDb().execute('UPDATE note SET summary = ?, updated_at = ? WHERE id = ?;', [
    summary,
    Date.now(),
    id,
  ]);
}

export function setTranscript(
  id: string,
  body: string,
  timestamps: TranscriptTimestamp[],
): void {
  getDb().execute(
    'UPDATE note SET body = ?, transcript_timestamps = ?, updated_at = ? WHERE id = ?;',
    [body, JSON.stringify(timestamps), Date.now(), id],
  );
}

export function deleteNote(id: string): void {
  // foreign_keys=ON cascades embedding + canvas_position rows.
  getDb().execute('DELETE FROM note WHERE id = ?;', [id]);
}

export function getNote(id: string): Note | null {
  const {rows} = getDb().execute('SELECT * FROM note WHERE id = ?;', [id]);
  const row = rows?._array?.[0] as NoteRow | undefined;
  return row ? rowToNote(row) : null;
}

/** Home grid feed, newest first. `query` is a plain-text LIKE (step 2). */
export function listNotes(query?: string): Note[] {
  const db = getDb();
  const res = query?.trim()
    ? db.execute(
        `SELECT * FROM note
           WHERE body LIKE ? OR summary LIKE ?
           ORDER BY updated_at DESC;`,
        [`%${query.trim()}%`, `%${query.trim()}%`],
      )
    : db.execute('SELECT * FROM note ORDER BY updated_at DESC;');
  return (res.rows?._array ?? []).map(r => rowToNote(r as NoteRow));
}

// --- embeddings -----------------------------------------------------------

export function setEmbedding(noteId: string, vector: Float32Array): void {
  getDb().execute(
    `INSERT INTO embedding (note_id, dim, vector) VALUES (?, ?, ?)
       ON CONFLICT(note_id) DO UPDATE SET dim = excluded.dim, vector = excluded.vector;`,
    [noteId, vector.length, vectorToBlob(vector)],
  );
}

/** All embeddings, loaded into memory for brute-force cosine (no vector DB). */
export function loadAllEmbeddings(): Embedding[] {
  const {rows} = getDb().execute('SELECT note_id, vector FROM embedding;');
  return (rows?._array ?? []).map(r => {
    const row = r as {note_id: string; vector: ArrayBuffer};
    return {noteId: row.note_id, vector: blobToVector(row.vector)};
  });
}

// --- canvas ---------------------------------------------------------------

export function setCanvasPosition(noteId: string, x: number, y: number): void {
  getDb().execute(
    `INSERT INTO canvas_position (note_id, x, y) VALUES (?, ?, ?)
       ON CONFLICT(note_id) DO UPDATE SET x = excluded.x, y = excluded.y;`,
    [noteId, x, y],
  );
}

export function loadCanvasPositions(): Record<string, CanvasPosition> {
  const {rows} = getDb().execute('SELECT note_id, x, y FROM canvas_position;');
  const out: Record<string, CanvasPosition> = {};
  for (const r of rows?._array ?? []) {
    const row = r as {note_id: string; x: number; y: number};
    out[row.note_id] = {noteId: row.note_id, x: row.x, y: row.y};
  }
  return out;
}
