import React, {useEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Sound from 'react-native-sound';
import type {TranscriptTimestamp} from '../db/types';
import {palette, radius, space} from '../theme';

/**
 * Plain play/pause player for retained voice-note audio (step 3). Audio is
 * KEPT, not discarded after transcription.
 *
 * `timestamps` are passed in and stored in v1 but NOT yet wired to scrubbing.
 * TODO(v2): tap a transcript line -> seek to its timestamp. The data is here;
 * only the interaction is deferred.
 */
export function AudioPlayer({
  path,
  timestamps: _timestamps,
}: {
  path: string;
  timestamps: TranscriptTimestamp[] | null;
}) {
  const soundRef = useRef<Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = new Sound(path, '', err => setReady(!err));
    soundRef.current = s;
    return () => {
      s.release();
      soundRef.current = null;
    };
  }, [path]);

  const toggle = () => {
    const s = soundRef.current;
    if (!s || !ready) return;
    if (playing) {
      s.pause();
      setPlaying(false);
    } else {
      setPlaying(true);
      s.play(() => setPlaying(false));
    }
  };

  return (
    <View style={styles.player}>
      <Pressable onPress={toggle} style={styles.btn} disabled={!ready}>
        <Text style={styles.btnLabel}>{playing ? '❚❚' : '▶'}</Text>
      </Pressable>
      <Text style={styles.label}>{ready ? 'voice note' : 'loading…'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.card,
    borderRadius: radius.card,
    padding: space(1),
    gap: space(1),
  },
  btn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.accents[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnLabel: {color: palette.bgTop, fontSize: 16, fontWeight: '700'},
  label: {color: palette.muted},
});
