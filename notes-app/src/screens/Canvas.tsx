import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type {Note, CanvasPosition} from '../db/types';
import {
  listNotes,
  loadAllEmbeddings,
  loadCanvasPositions,
  setCanvasPosition,
} from '../db/notes';
import {nudgePositions} from '../ml/spark';
import {palette, radius, space} from '../theme';

const CARD_W = 132;
const CARD_H = 96;

/**
 * Spark canvas. Cards in space, drag to arrange. Embeddings (already computed
 * on save) nudge semantically-near cards a little closer via a few relaxation
 * passes — proximity HINTS, not a node-graph hairball. Sparse and legible: a
 * moodboard, not a network diagram.
 */
export default function Canvas() {
  const {width, height} = useWindowDimensions();
  const [notes, setNotes] = useState<Note[]>([]);
  const [positions, setPositions] = useState<Record<string, CanvasPosition>>({});

  useEffect(() => {
    const all = listNotes();
    setNotes(all);

    const stored = loadCanvasPositions();
    const embeddings = loadAllEmbeddings();

    // Seed any note without a stored position (scattered), then let the spark
    // layer settle them with a few gentle passes.
    let seeded: Record<string, CanvasPosition> = {...stored};
    for (const n of all) {
      if (!seeded[n.id]) {
        seeded[n.id] = {
          noteId: n.id,
          x: Math.random() * (width - CARD_W),
          y: 80 + Math.random() * (height - CARD_H - 160),
        };
      }
    }
    for (let i = 0; i < 6; i++) {
      seeded = nudgePositions(seeded, embeddings);
    }
    setPositions(seeded);
  }, [width, height]);

  return (
    <View style={styles.canvas}>
      <Text style={styles.hint}>drag to arrange · nearness ≈ relatedness</Text>
      {notes.map(note => {
        const pos = positions[note.id];
        if (!pos) return null;
        return (
          <DraggableCard
            key={note.id}
            note={note}
            initial={pos}
            onSettle={(x, y) => setCanvasPosition(note.id, x, y)}
          />
        );
      })}
    </View>
  );
}

function DraggableCard({
  note,
  initial,
  onSettle,
}: {
  note: Note;
  initial: CanvasPosition;
  onSettle: (x: number, y: number) => void;
}) {
  const pan = useRef(new Animated.ValueXY({x: initial.x, y: initial.y})).current;
  const current = useRef({x: initial.x, y: initial.y});

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          pan.setOffset({x: current.current.x, y: current.current.y});
          pan.setValue({x: 0, y: 0});
        },
        onPanResponderMove: Animated.event([null, {dx: pan.x, dy: pan.y}], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_e, g) => {
          pan.flattenOffset();
          current.current = {
            x: current.current.x + g.dx,
            y: current.current.y + g.dy,
          };
          onSettle(current.current.x, current.current.y);
        },
      }),
    [pan, onSettle],
  );

  const title = note.summary || note.body || '(empty)';

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        styles.card,
        {borderColor: note.color, transform: pan.getTranslateTransform()},
      ]}>
      {note.kind === 'voice' && <Text style={styles.kind}>🎙</Text>}
      <Text style={styles.cardText} numberOfLines={4}>
        {title}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  canvas: {flex: 1, backgroundColor: palette.bgBottom},
  hint: {
    color: palette.muted,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: space(1),
  },
  card: {
    position: 'absolute',
    width: CARD_W,
    minHeight: CARD_H,
    backgroundColor: palette.card,
    borderRadius: radius.card,
    borderLeftWidth: 4,
    padding: space(1),
  },
  kind: {fontSize: 11, marginBottom: 2},
  cardText: {color: palette.text, fontSize: 13},
});
