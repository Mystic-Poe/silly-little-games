/**
 * JS bridge to the recording foreground service (RecordingService.kt).
 *
 * Recording MUST run in a mic-type foreground service with a persistent
 * notification — that's what lets capture continue from the bubble while
 * other apps are foregrounded. start() returns immediately; stop() resolves
 * with the retained audio file path (audio is kept, not discarded).
 */
import {NativeModules} from 'react-native';

interface RecordingNative {
  start(): Promise<void>;
  /** stops recording, returns the absolute path of the retained audio file */
  stop(): Promise<string>;
  isRecording(): Promise<boolean>;
}

const native = NativeModules.RecordingService as RecordingNative | undefined;

function guard(): RecordingNative {
  if (!native) {
    throw new Error(
      'RecordingService native module missing. Register NotesPackage() and rebuild.',
    );
  }
  return native;
}

export const RecordingService = {
  start: () => guard().start(),
  stop: () => guard().stop(),
  isRecording: () => guard().isRecording(),
  isAvailable: () => native != null,
};
