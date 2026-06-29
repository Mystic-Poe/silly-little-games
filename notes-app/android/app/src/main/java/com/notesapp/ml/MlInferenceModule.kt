package com.notesapp.ml

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray

/**
 * On-device ML: transcription, summary, embeddings. ALL local, ALL bursty —
 * each method runs once per saved note and finishes, letting the chip cool.
 * Never wire these to run continuously.
 *
 * This module is scaffolded with the JS-facing contract intact (so the app
 * compiles and runs end-to-end with empty results) but the model loading is
 * left as TODOs — that's steps 4–6. Resolve the model choices in DECISIONS.md
 * before filling these in.
 */
class MlInferenceModule(
  reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "MlInference"

  /**
   * TODO(step 4): Whisper (base, see DECISIONS.md) via ExecuTorch or
   * whisper.cpp. Return the transcript plus word/segment timestamps — Whisper
   * gives them for free and we store them in v1 for v2's tap-to-scrub.
   */
  @ReactMethod
  fun transcribe(audioPath: String, promise: Promise) {
    val result =
      Arguments.createMap().apply {
        putString("text", "")
        putArray("timestamps", Arguments.createArray())
      }
    promise.resolve(result) // TODO(step 4): real Whisper output
  }

  /**
   * TODO(step 5): ML Kit GenAI summarization feature check (Gemini Nano needs
   * a Pixel 8+/AICore-capable device). Drives the fallback decision in
   * summarize(). Until wired, report false so the safe fallback path is used.
   */
  @ReactMethod
  fun isNanoAvailable(promise: Promise) {
    promise.resolve(false) // TODO(step 5): real AICore/ML Kit GenAI check
  }

  /**
   * TODO(step 5): one-line summary.
   *   isNanoAvailable -> Gemini Nano via ML Kit GenAI summarization
   *   else            -> bundled Gemma ~1-3B fallback via LiteRT-LM (DECISIONS.md)
   */
  @ReactMethod
  fun summarize(text: String, promise: Promise) {
    promise.resolve("") // TODO(step 5): real summary
  }

  /**
   * TODO(step 6): EmbeddingGemma-300M via LiteRT, quantized (<200MB RAM).
   * Matryoshka output — truncate to `dim` (256 to start, 128 if you want it
   * cheaper). Return a plain float array; JS turns it into a Float32Array.
   */
  @ReactMethod
  fun embed(text: String, dim: Int, promise: Promise) {
    val out: WritableArray = Arguments.createArray()
    promise.resolve(out) // TODO(step 6): real EmbeddingGemma vector of length `dim`
  }
}
