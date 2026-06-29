# Build order

Sequenced so you're **never blocked waiting on an ML piece**. The app is useful
at step 1; every later step only adds. Ship and live on steps 1–3 before
sweating the model choices in 4–6.

Each step below is annotated with what this scaffold already provides
(`[scaffolded]`) vs. what is left as a clearly-marked `TODO(step N)` in the code.

### 1. Dumb spine — `[scaffolded]`
Bubble → text note → home grid → persists across restarts. No AI at all.
- `android/.../overlay/OverlayBubbleModule.kt` + `OverlayBubbleService.kt` — system overlay bubble
- `src/screens/QuickCapture.tsx` — text field + mic button (mic is a stub until step 3)
- `src/screens/HomeGrid.tsx` — Keep-style card grid
- `src/db/*` — SQLite schema + CRUD, persistence
- **If this loop already beats opening Keep, the project is real.**

### 2. Note detail + edit + plain-text search — `[scaffolded]`
- `src/screens/NoteDetail.tsx` — summary header → (audio player, step 3) → editable body
- `src/screens/HomeGrid.tsx` — top search bar, plain `LIKE` text match over `body`/`summary`

### 3. Voice capture — `[scaffolded bridge, native TODO]`
Foreground service + record + retain audio + audio player in detail. Still no AI.
- `android/.../recording/RecordingService.kt` — mic-type foreground service, persistent notification — `TODO(step 3)`: wire `MediaRecorder`
- `src/native/RecordingService.ts` — JS bridge (start/stop → returns `audio_path`)
- `src/screens/NoteDetail.tsx` — audio player block for `kind === 'voice'`

### 4. Transcription — `TODO(step 4)`
Whisper → transcript + **stored timestamps** under the player.
- `src/native/MlInference.ts` → `transcribe(audioPath)` returns `{ text, timestamps }`
- `android/.../ml/MlInferenceModule.kt` — `TODO(step 4)`: load Whisper (ExecuTorch / whisper.cpp)
- store `transcript_timestamps` JSON in v1 even though tap-to-scrub UI is v2

### 5. Summary — `TODO(step 5)`
Nano/Gemma one-liner as the note header. Wire device-gating + fallback here.
- `src/native/MlInference.ts` → `summarize(text)` + `isNanoAvailable()`
- `android/.../ml/MlInferenceModule.kt` — `TODO(step 5)`: ML Kit GenAI summarization (Nano) with bundled Gemma/Qwen fallback (see `DECISIONS.md`)

### 6. Embeddings + canvas — `[scaffolded math + canvas, native embed TODO]`
EmbeddingGemma on save; drag-arrange board; **brute-force cosine** drives spark layout.
- `src/native/MlInference.ts` → `embed(text)` returns `Float32Array` (256-dim)
- `android/.../ml/MlInferenceModule.kt` — `TODO(step 6)`: EmbeddingGemma-300M via LiteRT
- `src/ml/spark.ts` — `[scaffolded]` cosine + top-k neighbors + proximity nudge (in-memory, NO vector DB)
- `src/screens/Canvas.tsx` — `[scaffolded]` drag-to-arrange + soft proximity hints

### 7. Share — `[scaffolded export, OAuth TODO]`
Google OAuth → push single note to a Doc / plain export. No background sync (v2).
- `src/share/shareNote.ts` — plain export `[scaffolded]`; `TODO(step 7)`: Docs API push via OAuth

---

## Thermal rule (applies to all ML steps)
Design for **bursty** inference. Embed and summarize **once**, right after a note
is saved — never run continuous/always-on inference. See `src/db/notes.ts`
(`saveNote` is the single place ML enrichment is triggered, fire-and-forget).

## Similarity rule
**No vector database in v1.** Brute-force cosine over all stored embeddings held
in memory is milliseconds even at thousands of notes. Add `sqlite-vec` /
ObjectBox only if you ever actually feel the lag.
