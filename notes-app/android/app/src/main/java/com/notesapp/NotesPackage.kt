package com.notesapp

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager
import com.notesapp.ml.MlInferenceModule
import com.notesapp.overlay.OverlayBubbleModule
import com.notesapp.recording.RecordingModule

/**
 * Registers the three native modules RN can't cleanly own.
 * Add this to MainApplication.kt:  packages.add(NotesPackage())
 */
class NotesPackage : ReactPackage {
  override fun createNativeModules(
    reactContext: ReactApplicationContext
  ): List<NativeModule> =
    listOf(
      OverlayBubbleModule(reactContext),
      RecordingModule(reactContext),
      MlInferenceModule(reactContext),
    )

  override fun createViewManagers(
    reactContext: ReactApplicationContext
  ): List<ViewManager<*, *>> = emptyList()
}
