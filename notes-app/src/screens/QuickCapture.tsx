import React, {useCallback, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../App';
import {saveNote} from '../db/notes';
import {RecordingService} from '../native/RecordingService';
import {palette, radius, space} from '../theme';

/**
 * The signature surface. A text field and a mic button. NOTHING else.
 *  - typing then dismiss is instant (synchronous saveNote, no await)
 *  - voice fires record -> (background) transcribe -> summary inside the
 *    foreground service, so this sheet closes immediately and the note fills
 *    in a beat later.
 */
export function CaptureSheet({onDone}: {onDone: () => void}) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const startedRef = useRef(false);

  const saveText = useCallback(() => {
    if (text.trim()) {
      saveNote({kind: 'text', body: text.trim()}); // instant, no await
    }
    onDone();
  }, [text, onDone]);

  const toggleRecord = useCallback(async () => {
    try {
      if (!recording) {
        setBusy(true);
        await RecordingService.start();
        startedRef.current = true;
        setRecording(true);
        setBusy(false);
      } else {
        setBusy(true);
        const audioPath = await RecordingService.stop();
        // Save immediately with the audio; transcript/summary land later via
        // enrichNote (fire-and-forget). Sheet closes now.
        saveNote({kind: 'voice', audioPath});
        onDone();
      }
    } catch (e) {
      setBusy(false);
      setRecording(false);
      // Recording unavailable (e.g. native module not built yet) — fall back
      // to whatever text was typed so capture never silently fails.
      saveText();
    }
  }, [recording, onDone, saveText]);

  return (
    <View style={styles.sheet}>
      <TextInput
        style={styles.input}
        placeholder="what's the thought?"
        placeholderTextColor={palette.muted}
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        onSubmitEditing={saveText}
      />
      <View style={styles.row}>
        <Pressable
          onPress={toggleRecord}
          disabled={busy}
          style={[styles.mic, recording && styles.micActive]}>
          {busy ? (
            <ActivityIndicator color={palette.bgTop} />
          ) : (
            <Text style={styles.micLabel}>{recording ? '■ stop' : '🎙'}</Text>
          )}
        </Pressable>
        <Pressable onPress={saveText} style={styles.save}>
          <Text style={styles.saveLabel}>save</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Stack-screen wrapper: dismisses back to the grid when done. */
export default function QuickCapture({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Capture'>) {
  return (
    <View style={styles.modalBackdrop}>
      <CaptureSheet onDone={() => navigation.goBack()} />
    </View>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {flex: 1, justifyContent: 'flex-end', backgroundColor: palette.bgTop},
  sheet: {
    backgroundColor: palette.card,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space(2),
  },
  input: {
    color: palette.text,
    fontSize: 18,
    minHeight: 96,
    textAlignVertical: 'top',
  },
  row: {flexDirection: 'row', alignItems: 'center', marginTop: space(1.5)},
  mic: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.accents[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  micActive: {backgroundColor: palette.accents[7]},
  micLabel: {fontSize: 20, color: palette.bgTop, fontWeight: '700'},
  save: {
    marginLeft: 'auto',
    paddingHorizontal: space(3),
    paddingVertical: space(1.5),
    borderRadius: radius.card,
    backgroundColor: palette.accents[4],
  },
  saveLabel: {color: palette.bgTop, fontSize: 16, fontWeight: '700'},
});
