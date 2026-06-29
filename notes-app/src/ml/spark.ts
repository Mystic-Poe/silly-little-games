/**
 * Spark = juxtaposition that sparks, not correct retrieval. Looser is fine,
 * surprising is good.
 *
 * NO vector database. Brute-force cosine over all stored embeddings held in
 * memory is milliseconds even at thousands of notes for one person. If you ever
 * actually feel lag, THEN reach for sqlite-vec / ObjectBox — not before.
 */
import type {Embedding, CanvasPosition} from '../db/types';

export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export interface Neighbor {
  noteId: string;
  score: number;
}

/** Top-k cosine neighbors of `noteId` across all embeddings. */
export function topNeighbors(
  noteId: string,
  embeddings: Embedding[],
  k = 5,
): Neighbor[] {
  const self = embeddings.find(e => e.noteId === noteId);
  if (!self) return [];
  return embeddings
    .filter(e => e.noteId !== noteId)
    .map(e => ({noteId: e.noteId, score: cosine(self.vector, e.vector)}))
    .sort((x, y) => y.score - x.score)
    .slice(0, k);
}

/**
 * One relaxation pass that nudges semantically-near cards a little closer and
 * lightly separates everything so cards don't stack. Intentionally gentle and
 * iterative — the canvas calls this a few times per layout to settle, NOT a
 * full force-directed graph (we want a moodboard, not a hairball).
 */
export function nudgePositions(
  positions: Record<string, CanvasPosition>,
  embeddings: Embedding[],
  opts: {pull?: number; repel?: number; topK?: number} = {},
): Record<string, CanvasPosition> {
  const pull = opts.pull ?? 0.04;
  const repel = opts.repel ?? 1400;
  const topK = opts.topK ?? 3;

  const next: Record<string, CanvasPosition> = {};
  for (const id of Object.keys(positions)) {
    next[id] = {...positions[id]!};
  }

  for (const e of embeddings) {
    const p = next[e.noteId];
    if (!p) continue;

    // attraction toward strongest neighbors (weighted by similarity)
    for (const nb of topNeighbors(e.noteId, embeddings, topK)) {
      const q = next[nb.noteId];
      if (!q) continue;
      p.x += (q.x - p.x) * pull * nb.score;
      p.y += (q.y - p.y) * pull * nb.score;
    }

    // soft separation so nothing overlaps
    for (const other of Object.values(next)) {
      if (other.noteId === p.noteId) continue;
      const dx = p.x - other.x;
      const dy = p.y - other.y;
      const d2 = dx * dx + dy * dy + 0.01;
      if (d2 < repel) {
        const f = (repel - d2) / repel / Math.sqrt(d2);
        p.x += dx * f * 6;
        p.y += dy * f * 6;
      }
    }
  }
  return next;
}
