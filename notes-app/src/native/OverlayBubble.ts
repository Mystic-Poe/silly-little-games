/**
 * JS bridge to the native overlay bubble (OverlayBubbleModule.kt).
 *
 * The bubble is a system overlay (SYSTEM_ALERT_WINDOW) that floats over every
 * app. Tapping it launches the QuickCapture component registered in index.js.
 * iOS forbids floating overlays — this is Android-only by design.
 */
import {NativeModules} from 'react-native';

interface OverlayBubbleNative {
  /** true once the user has granted SYSTEM_ALERT_WINDOW */
  hasPermission(): Promise<boolean>;
  /** routes the user to Settings.ACTION_MANAGE_OVERLAY_PERMISSION */
  requestPermission(): Promise<void>;
  /** start the floating bubble service (persistent until stopped) */
  show(): Promise<void>;
  hide(): Promise<void>;
}

const native = NativeModules.OverlayBubble as OverlayBubbleNative | undefined;

function guard(): OverlayBubbleNative {
  if (!native) {
    throw new Error(
      'OverlayBubble native module missing. Did you register NotesPackage() ' +
        'in MainApplication.kt and rebuild the Android app?',
    );
  }
  return native;
}

export const OverlayBubble = {
  hasPermission: () => guard().hasPermission(),
  requestPermission: () => guard().requestPermission(),
  show: () => guard().show(),
  hide: () => guard().hide(),
  isAvailable: () => native != null,
};
