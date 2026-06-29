import React, {useCallback, useEffect, useState} from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../App';
import type {Note} from '../db/types';
import {listNotes} from '../db/notes';
import NoteCard from '../components/NoteCard';
import {OverlayBubble} from '../native/OverlayBubble';
import {palette, radius, space} from '../theme';

/**
 * Keep-style searchable grid. Plain-text match only (step 2) — this is NOT a
 * search engine over your notes; that's NotebookLM's job, deliberately out.
 */
export default function HomeGrid({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Home'>) {
  const [query, setQuery] = useState('');
  const [notes, setNotes] = useState<Note[]>([]);

  const refresh = useCallback(() => setNotes(listNotes(query)), [query]);

  // re-query on focus (returning from capture/detail) and on query change
  useFocusEffect(useCallback(() => refresh(), [refresh]));
  useEffect(() => refresh(), [refresh]);

  // Offer to enable the floating bubble on first open (Android special perm).
  useEffect(() => {
    if (!OverlayBubble.isAvailable()) return;
    (async () => {
      if (await OverlayBubble.hasPermission()) {
        OverlayBubble.show();
      }
    })();
  }, []);

  const open = useCallback(
    (note: Note) => navigation.navigate('Detail', {noteId: note.id}),
    [navigation],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.search}
          placeholder="search notes"
          placeholderTextColor={palette.muted}
          value={query}
          onChangeText={setQuery}
        />
        <Pressable
          style={styles.spark}
          onPress={() => navigation.navigate('Canvas')}>
          <Text style={styles.sparkLabel}>✦ spark</Text>
        </Pressable>
      </View>

      <FlatList
        data={notes}
        keyExtractor={n => n.id}
        numColumns={2}
        renderItem={({item}) => <NoteCard note={item} onPress={open} />}
        contentContainerStyle={styles.grid}
        ListEmptyComponent={
          <Text style={styles.empty}>
            no notes yet — tap + (or the bubble) to capture one
          </Text>
        }
      />

      <Pressable
        style={styles.fab}
        onPress={() => navigation.navigate('Capture')}>
        <Text style={styles.fabLabel}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: palette.bgTop},
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space(1.5),
    paddingBottom: space(1),
    gap: space(1),
  },
  search: {
    flex: 1,
    backgroundColor: palette.card,
    borderRadius: radius.card,
    paddingHorizontal: space(1.5),
    paddingVertical: space(1),
    color: palette.text,
  },
  spark: {
    paddingHorizontal: space(1.5),
    paddingVertical: space(1),
    borderRadius: radius.card,
    backgroundColor: palette.card,
  },
  sparkLabel: {color: palette.accents[5], fontWeight: '700'},
  grid: {padding: space(0.75), paddingBottom: space(12)},
  empty: {color: palette.muted, textAlign: 'center', marginTop: space(6)},
  fab: {
    position: 'absolute',
    right: space(2.5),
    bottom: space(3),
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: palette.accents[4],
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  fabLabel: {color: palette.bgTop, fontSize: 32, fontWeight: '700', marginTop: -2},
});
