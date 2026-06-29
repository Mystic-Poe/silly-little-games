import React from 'react';
import {BackHandler, StyleSheet, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {CaptureSheet} from './QuickCapture';
import {palette} from '../theme';

/**
 * Standalone root registered as 'QuickCapture' in index.js. The native overlay
 * bubble launches THIS (not the full app) so a bubble tap drops you straight
 * into the capture sheet over whatever app is open. When done we just finish
 * the activity — handled natively; here we close the RN view.
 */
export default function QuickCaptureRoot() {
  const onDone = () => {
    // The hosting activity (launched by the overlay) listens for back-press to
    // finish itself. Saving already happened synchronously in CaptureSheet.
    BackHandler.exitApp();
  };

  return (
    <SafeAreaProvider>
      <View style={styles.backdrop}>
        <CaptureSheet onDone={onDone} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  // Transparent-ish so the underlying app shows through the overlay activity.
  backdrop: {flex: 1, justifyContent: 'flex-end', backgroundColor: palette.bgTop + 'cc'},
});
