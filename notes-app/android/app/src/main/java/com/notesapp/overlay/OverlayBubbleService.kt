package com.notesapp.overlay

import android.app.Service
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.ImageView
import kotlin.math.abs

/**
 * Hosts the floating bubble view. The bubble is draggable and, on tap (not
 * drag), launches CaptureActivity so you drop straight into the capture sheet.
 *
 * Kept deliberately tiny — one circular view, no menus. Low friction is the
 * whole point.
 */
class OverlayBubbleService : Service() {

  private lateinit var windowManager: WindowManager
  private var bubble: View? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (bubble == null) addBubble()
    return START_STICKY
  }

  private fun addBubble() {
    windowManager = getSystemService(WINDOW_SERVICE) as WindowManager

    val view =
      ImageView(this).apply {
        // TODO(step 1 polish): replace with a pastel bubble drawable.
        setImageResource(android.R.drawable.ic_input_add)
        setBackgroundColor(0x66000000.toInt())
      }

    val type =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
      }

    val params =
      WindowManager.LayoutParams(
          WindowManager.LayoutParams.WRAP_CONTENT,
          WindowManager.LayoutParams.WRAP_CONTENT,
          type,
          WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
          PixelFormat.TRANSLUCENT,
        )
        .apply {
          gravity = Gravity.TOP or Gravity.START
          x = 24
          y = 320
        }

    attachDragAndTap(view, params)
    windowManager.addView(view, params)
    bubble = view
  }

  /** Drag to move; a tap with negligible movement opens capture. */
  private fun attachDragAndTap(view: View, params: WindowManager.LayoutParams) {
    var downX = 0f
    var downY = 0f
    var startX = 0
    var startY = 0

    view.setOnTouchListener { v, event ->
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          downX = event.rawX
          downY = event.rawY
          startX = params.x
          startY = params.y
          true
        }
        MotionEvent.ACTION_MOVE -> {
          params.x = startX + (event.rawX - downX).toInt()
          params.y = startY + (event.rawY - downY).toInt()
          windowManager.updateViewLayout(v, params)
          true
        }
        MotionEvent.ACTION_UP -> {
          val moved = abs(event.rawX - downX) + abs(event.rawY - downY)
          if (moved < 12f) openCapture()
          true
        }
        else -> false
      }
    }
  }

  private fun openCapture() {
    val intent =
      Intent(this, CaptureActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    startActivity(intent)
  }

  override fun onDestroy() {
    super.onDestroy()
    bubble?.let { windowManager.removeView(it) }
    bubble = null
  }
}
