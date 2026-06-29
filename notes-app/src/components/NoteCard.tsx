import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {Note} from '../db/types';
import {palette, radius, space} from '../theme';

interface Props {
  note: Note;
  onPress: (note: Note) => void;
}

/** Keep-simple card. Summary if we have one, else a snippet of the body. */
function NoteCard({note, onPress}: Props) {
  const title = note.summary || firstLine(note.body) || '(empty note)';
  const showBody = !!note.summary && !!note.body && note.summary !== note.body;

  return (
    <Pressable
      onPress={() => onPress(note)}
      style={[styles.card, {borderColor: note.color}]}>
      <View style={[styles.dot, {backgroundColor: note.color}]} />
      {note.kind === 'voice' && <Text style={styles.kind}>🎙 voice</Text>}
      <Text style={styles.title} numberOfLines={3}>
        {title}
      </Text>
      {showBody && (
        <Text style={styles.body} numberOfLines={4}>
          {note.body}
        </Text>
      )}
    </Pressable>
  );
}

function firstLine(s: string): string {
  return s.split('\n')[0] ?? '';
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.card,
    borderRadius: radius.card,
    borderLeftWidth: 4,
    padding: space(1.5),
    margin: space(0.75),
    flex: 1,
    minHeight: 96,
  },
  dot: {width: 8, height: 8, borderRadius: 4, marginBottom: space(0.5)},
  kind: {color: palette.muted, fontSize: 11, marginBottom: 2},
  title: {color: palette.text, fontSize: 15, fontWeight: '600'},
  body: {color: palette.muted, fontSize: 13, marginTop: space(0.5)},
});

export default React.memo(NoteCard);
