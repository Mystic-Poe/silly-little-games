# Open decisions (for Po)

These are the v1 model choices from §9 of the build plan. They don't block
steps 1–3, but step 5/6 need them resolved. Defaults below are encoded in the
scaffold so the code compiles; change them here and in `src/native/MlInference.ts`.

| Decision | Options | Scaffold default | Resolve before |
|---|---|---|---|
| Fallback summary model (non-Nano devices) | Gemma vs Qwen; LiteRT-LM vs ExecuTorch | **Gemma ~1–3B via LiteRT-LM** (keeps the runtime stack coherent with EmbeddingGemma) | step 5 |
| Whisper size | `base` (faster/lighter) vs `small` (more accurate) | **`base`** — test on your phone with your voice; flip to `small` if accuracy bites | step 4 |
| Embedding dimension | 768 / 512 / 256 / 128 (Matryoshka) | **256** — drop to 128 if you want cheaper/faster vectors; spark tolerates loose | step 6 |
| Minimum target device | which Android phone is the floor | **unset** — decides whether Nano is on the table at all; until set, assume fallback-always | step 5 |

## Why these defaults

- **Gemma fallback over Qwen:** EmbeddingGemma is already Gemma-family on LiteRT;
  staying in one runtime (LiteRT-LM) avoids carrying two inference stacks.
- **Whisper `base`:** single-user, single-voice, mostly quiet capture. `base` is
  almost always enough and runs cooler — matters for the thermal rule. Bump to
  `small` only after real-world misses.
- **256-dim:** spark is about *surprising juxtaposition*, not precise retrieval,
  so the quality floor is low and 128 is likely fine. Start 256, measure, shrink.
- **Min device unset:** this is genuinely yours to pick. Until you do, the
  scaffold treats Nano as unavailable and always uses the bundled fallback, which
  is the safe superset (works everywhere, just slower on flagships).

## Device gating (encoded in `MlInference.ts`)

```
isNanoAvailable()  // -> ML Kit GenAI feature check (Pixel 8+/AICore)
  true  -> summarize via Gemini Nano
  false -> summarize via bundled Gemma fallback
```
