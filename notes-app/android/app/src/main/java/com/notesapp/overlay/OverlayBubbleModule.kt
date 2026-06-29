package com.notesapp.overlay

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Bridge for the floating overlay bubble — the signature interaction. The
 * bubble is a SYSTEM_ALERT_WINDOW that floats over every app; tapping it
 * launches CaptureActivity (the 'QuickCapture' RN root) over whatever is open.
 *
 * SYSTEM_ALERT_WINDOW is a "special" permission, so we can't just request it —
 * we route the user to the system settings screen.
 */
class OverlayBubbleModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "OverlayBubble"

  @ReactMethod
  fun hasPermission(promise: Promise) {
    val granted =
      Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
        Settings.canDrawOverlays(reactContext)
    promise.resolve(granted)
  }

  @ReactMethod
  fun requestPermission(promise: Promise) {
    val intent =
      Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.parse("package:${reactContext.packageName}"),
        )
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    reactContext.startActivity(intent)
    promise.resolve(null)
  }

  @ReactMethod
  fun show(promise: Promise) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
      !Settings.canDrawOverlays(reactContext)
    ) {
      promise.reject("NO_OVERLAY_PERMISSION", "SYSTEM_ALERT_WINDOW not granted")
      return
    }
    val intent = Intent(reactContext, OverlayBubbleService::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      reactContext.startForegroundService(intent)
    } else {
      reactContext.startService(intent)
    }
    promise.resolve(null)
  }

  @ReactMethod
  fun hide(promise: Promise) {
    reactContext.stopService(Intent(reactContext, OverlayBubbleService::class.java))
    promise.resolve(null)
  }
}
