package com.notesapp.recording

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import com.facebook.react.bridge.Promise
import java.io.File

/**
 * Mic-type foreground service that records to an .m4a in the app's files dir
 * and retains it. The persistent notification is mandatory for a mic
 * foreground service on modern Android.
 *
 * TODO(step 3): the MediaRecorder wiring below is the real implementation;
 * verify codec/container on your minimum target device (see DECISIONS.md).
 */
class RecordingService : Service() {

  companion object {
    const val ACTION_START = "com.notesapp.recording.START"
    const val ACTION_STOP = "com.notesapp.recording.STOP"
    private const val CHANNEL_ID = "recording"
    private const val NOTIF_ID = 42

    @Volatile var isRecording = false
    // Handed back to JS when stop() completes (see RecordingModule.stop).
    @Volatile var pendingStopPromise: Promise? = null
  }

  private var recorder: MediaRecorder? = null
  private var outputPath: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_START -> startRecording()
      ACTION_STOP -> stopRecording()
    }
    return START_NOT_STICKY
  }

  private fun startRecording() {
    if (isRecording) return
    startForegroundCompat()

    val file = File(filesDir, "voice_${System.currentTimeMillis()}.m4a")
    outputPath = file.absolutePath

    val rec =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(this)
      else @Suppress("DEPRECATION") MediaRecorder()

    rec.apply {
      setAudioSource(MediaRecorder.AudioSource.MIC)
      setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
      setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
      setAudioEncodingBitRate(96_000)
      setAudioSamplingRate(44_100)
      setOutputFile(outputPath)
      prepare()
      start()
    }
    recorder = rec
    isRecording = true
  }

  private fun stopRecording() {
    val path = outputPath
    try {
      recorder?.apply {
        stop()
        release()
      }
    } catch (_: Exception) {
      // a stop() right after start() can throw; the file may be empty/short
    } finally {
      recorder = null
      isRecording = false
    }

    pendingStopPromise?.resolve(path)
    pendingStopPromise = null

    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun startForegroundCompat() {
    val nm = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, "Recording", NotificationManager.IMPORTANCE_LOW)
      )
    }
    val notif: Notification =
      Notification.Builder(this, CHANNEL_ID)
        .setContentTitle("notes")
        .setContentText("recording…")
        .setSmallIcon(android.R.drawable.ic_btn_speak_now)
        .setOngoing(true)
        .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
    } else {
      startForeground(NOTIF_ID, notif)
    }
  }
}
