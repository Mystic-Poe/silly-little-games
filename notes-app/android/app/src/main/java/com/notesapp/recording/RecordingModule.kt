package com.notesapp.recording

import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Bridge for voice capture. Recording runs in a mic-type FOREGROUND SERVICE
 * with a persistent notification — required to keep recording while the bubble
 * is used over other apps. start() launches the service; stop() tears it down
 * and resolves with the retained audio file path (audio is KEPT).
 */
class RecordingModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "RecordingService"

  @ReactMethod
  fun start(promise: Promise) {
    val intent =
      Intent(reactContext, RecordingService::class.java).apply {
        action = RecordingService.ACTION_START
      }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      reactContext.startForegroundService(intent)
    } else {
      reactContext.startService(intent)
    }
    promise.resolve(null)
  }

  @ReactMethod
  fun stop(promise: Promise) {
    // The service writes the final path to a result holder as it stops.
    RecordingService.pendingStopPromise = promise
    val intent =
      Intent(reactContext, RecordingService::class.java).apply {
        action = RecordingService.ACTION_STOP
      }
    reactContext.startService(intent)
  }

  @ReactMethod
  fun isRecording(promise: Promise) {
    promise.resolve(RecordingService.isRecording)
  }
}
