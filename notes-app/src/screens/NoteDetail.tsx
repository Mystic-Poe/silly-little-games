import React, {useEffect, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../App';
import type {Note} from '../db/types';
import {getNote, updateBody, deleteNote} from '../db/notes';
import {exportNote} from '../share/shareNote';
import {AudioPlayer} from '../components/AudioPlayer';
import {palette, radius, space} from '../theme';

/**
 * Layout, top to bottom (per spec):
 *   summary (header) -> audio player (voice notes only) -> transcript/body (editable)
 * Share lives here. Editing the body writes back on blur.
 */
export default function NoteDetail({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Detail'>) {
  const {noteId} = route.params;
  const [note, setNote] = useState<Note | null>(null);
  const [body, setBody] = useState('');

  useEffect(() => {
    const n = getNote(noteId);
    setNote(n);
    setBody(n?.body ?? '');
  }, [noteId]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        note ? (
          <Pressable onPress={() => exportNote(note)} hitSlop={12}>
            <Text style={styles.action}>share</Text>
          </Pressable>
        ) : null,
    });
  }, [navigation, note]);

  if (!note) return <View style={styles.screen} />;

  const saveBody = () => {
    if (body !== note.body) {
      updateBody(note.id, body);
      setNote({...note, body});
    }
  };

  const remove = () => {
    deleteNote(note.id);
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.colorBar, {backgroundColor: note.color}]} />

      <Text style={styles.summary}>
        {note.summary || (note.kind === 'voice' ? 'transcribing…' : 'note')}
      </Text>

      {note.kind === 'voice' && note.audioPath && (
        <AudioPlayer path={note.audioPath} timestamps={note.transcriptTimestamps} />
      )}

      <TextInput
        style={styles.body}
        value={body}
        onChangeText={setBody}
        onBlur={saveBody}
        multiline
        placeholder={note.kind === 'voice' ? 'transcript…' : 'note…'}
        placeholderTextColor={palette.muted}
      />

      <Pressable onPress={remove} style={styles.delete}>
        <Text style={styles.deleteLabel}>delete</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: palette.bgTop},
  content: {padding: space(2)},
  colorBar: {height: 4, width: 48, borderRadius: 2, marginBottom: space(2)},
  summary: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: space(2),
  },
  body: {
    color: palette.text,
    fontSize: 16,
    lineHeight: 24,
    minHeight: 160,
    textAlignVertical: 'top',
    marginTop: space(2),
  },
  action: {color: palette.accents[4], fontSize: 16, fontWeight: '600'},
  delete: {marginTop: space(4), alignSelf: 'flex-start'},
  deleteLabel: {color: palette.accents[7], fontSize: 14},
});
