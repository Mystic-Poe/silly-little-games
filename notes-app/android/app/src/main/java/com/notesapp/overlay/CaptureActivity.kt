package com.notesapp.overlay

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

/**
 * A thin, transparent RN activity that renders the 'QuickCapture' component
 * (registered in index.js) rather than the full app. Launched by the overlay
 * bubble so a tap drops you straight into the capture sheet over whatever app
 * is open. Finishes itself when capture is done (CaptureSheet -> exitApp).
 *
 * Declare in AndroidManifest.xml with a translucent theme:
 *   android:theme="@style/Theme.Transparent" android:excludeFromRecents="true"
 */
class CaptureActivity : ReactActivity() {

  override fun getMainComponentName(): String = "QuickCapture"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
    DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    // Pass null so the RN root mounts fresh each time the bubble is tapped.
    super.onCreate(null)
  }
}
