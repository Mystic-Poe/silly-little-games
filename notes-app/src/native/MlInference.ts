/**
 * JS bridge to on-device ML (MlInferenceModule.kt) + the single enrichment
 * pipeline. Three jobs, all local, all BURSTY (run once per saved note):
 *
 *   transcribe — Whisper (base) -> { text, timestamps }          (step 4)
 *   summarize  — Gemini Nano w/ bundled Gemma fallback -> string (step 5)
 *   embed      — EmbeddingGemma-300M -> Float32Array (256-dim)   (step 6)
 *
 * See DECISIONS.md for the model choices encoded here.
 */
import {NativeModules} from 'react-native';
import type {Note, TranscriptTimestamp} from '../db/types';
import {setSummary, setTranscript, setEmbedding} from '../db/notes';

export const EMBED_DIM = 256; // DECISIONS.md: start 256, drop to 128 if desired

interface MlNative {
  transcribe(
    audioPath: string,
  ): Promise<{text: string; timestamps: TranscriptTimestamp[]}>;
  /** ML Kit GenAI feature check (Pixel 8+/AICore). false -> use fallback. */
  isNanoAvailable(): Promise<boolean>;
  summarize(text: string): Promise<string>;
  embed(text: string, dim: number): Promise<number[]>;
}

const native = NativeModules.MlInference as MlNative | undefined;

export const MlInference = {
  isAvailable: () => native != null,
  isNanoAvailable: () => native?.isNanoAvailable() ?? Promise.resolve(false),
  transcribe: (p: string) =>
    native?.transcribe(p) ??
    Promise.resolve({text: '', timestamps: [] as TranscriptTimestamp[]}),
  summarize: (t: string) => native?.summarize(t) ?? Promise.resolve(''),
  embed: async (t: string): Promise<Float32Array> => {
    const arr = (await native?.embed(t, EMBED_DIM)) ?? [];
    return new Float32Array(arr);
  },
};

/**
 * The one place enrichment happens — called fire-and-forget from saveNote.
 * Sequenced so each step writes back as it finishes; the UI re-reads and the
 * note visibly fills in. Each await is a short burst that lets the chip cool
 * between stages (thermal rule).
 *
 * Until the native module is wired (steps 4–6), these resolve to empty and the
 * note simply stays a plain text/voice note — nothing breaks.
 */
export async function enrichNote(note: Note): Promise<void> {
  let body = note.body;

  // 1. voice -> transcript (+ stored timestamps for v2 tap-to-scrub)
  if (note.kind === 'voice' && note.audioPath) {
    const {text, timestamps} = await MlInference.transcribe(note.audioPath);
    if (text) {
      body = text;
      setTranscript(note.id, text, timestamps);
    }
  }

  if (!body.trim()) return;

  // 2. one-line summary (Nano where available, bundled Gemma fallback else)
  const summary = await MlInference.summarize(body);
  if (summary) setSummary(note.id, summary);

  // 3. embedding for spark
  const vector = await MlInference.embed(body);
  if (vector.length) setEmbedding(note.id, vector);
}
