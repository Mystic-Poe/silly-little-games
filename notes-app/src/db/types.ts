/**
 * The whole data model. Four tables, one optional. Note what's ABSENT:
 * no folders, no tags, no links table. Connections are computed live
 * (see src/ml/spark.ts), never stored — that keeps them surprising.
 *
 * Resist adding to this.
 */

export type NoteKind = 'text' | 'voice';

/** Whisper word/segment timing. Stored in v1; tap-to-scrub UI is v2. */
export interface TranscriptTimestamp {
  /** the word or segment text */
  text: string;
  /** start time in seconds within the audio */
  start: number;
  /** end time in seconds within the audio */
  end: number;
}

/** `note` table */
export interface Note {
  id: string;
  kind: NoteKind;
  /** the text, or the transcript for voice notes */
  body: string;
  /** the one-line summary (filled in by the summary model, may be empty early) */
  summary: string;
  /** null for text notes; file path for voice notes (audio is RETAINED) */
  audioPath: string | null;
  /** JSON-decoded Whisper timings; null until transcription runs */
  transcriptTimestamps: TranscriptTimestamp[] | null;
  /** house-palette hex, e.g. '#a0c4ff' */
  color: string;
  createdAt: number;
  updatedAt: number;
}

/** `embedding` table (could also be a blob column on note) */
export interface Embedding {
  noteId: string;
  /** float array — 256-dim EmbeddingGemma to start (see DECISIONS.md) */
  vector: Float32Array;
}

/** `canvas_position` table */
export interface CanvasPosition {
  noteId: string;
  x: number;
  y: number;
}
