// "Mon carnet" on a principle, exercise or habit sheet: one private note per element (2 000 characters
// at most), never sent to the AI.
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Keyboard, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, TextField, useScreenScroll } from '@/components/ui';
import { isOnline } from '@/features/offline/sync';
import { noteErrorKey } from '@/features/notes/errors';
import { useUserId } from '@/lib/auth/AuthProvider';
import { PremiumNotice } from '@/features/subscription/PremiumNotice';
import {
  deleteNote,
  notesKey,
  saveNote,
  useIsPremium,
  useNotes,
  type NoteEntity,
} from '@/lib/queries';
import { spacing } from '@/theme';

export const NOTE_MAX_LENGTH = 2000;

const HINTS = {
  exercise: 'notes.hintExercise',
  principle: 'notes.hintPrinciple',
  habit: 'notes.hintHabit',
} as const satisfies Record<NoteEntity, string>;

export function NoteCard({ entityType, entityId }: { entityType: NoteEntity; entityId: string }) {
  const { t } = useTranslation();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const notes = useNotes(userId);
  const premium = useIsPremium(userId);
  const note = (notes.data ?? []).find(
    (n) => n.entity_type === entityType && n.entity_id === entityId,
  );
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const screen = useScreenScroll();
  const focused = useRef(false);
  // Once the keyboard is shown (its height known), bring the whole notebook card above it:
  // the field, the counter and the save button
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      if (focused.current) screen?.scrollToEnd(true);
    });
    return () => show.remove();
  }, [screen]);
  if (notes.isPending) return null;
  // Habit notebook: written with Premium, existing notes stay readable
  if (entityType === 'habit' && premium.data === false) {
    return (
      <Card>
        <AppText variant="bodyStrong">{t('notes.title')}</AppText>
        {note ? <AppText tone="body">{note.body}</AppText> : null}
        <PremiumNotice feature="habitNotes" />
      </Card>
    );
  }
  // The notebook sits at the bottom of the sheets: keep the field in view while typing
  const keepInView = (animated: boolean) => {
    if (focused.current) screen?.scrollToEnd(animated);
  };

  const value = draft ?? note?.body ?? '';
  const changed = value.trim() !== (note?.body ?? '').trim();
  const refresh = () => queryClient.invalidateQueries({ queryKey: notesKey(userId) });

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await saveNote(entityType, entityId, value.trim());
      await refresh();
      setDraft(null);
      setMessage({ text: t('notes.saved'), ok: true });
    } catch (error) {
      setMessage({ text: t(noteErrorKey(error, isOnline())), ok: false });
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!note) return;
    Alert.alert(t('notes.deleteTitle'), t('notes.deleteBody'), [
      { text: t('notes.keep'), style: 'cancel' },
      {
        text: t('notes.delete'),
        style: 'destructive',
        onPress: () => {
          void deleteNote(note.id)
            .then(refresh)
            .then(() => {
              setDraft(null);
              setMessage({ text: t('notes.deleted'), ok: true });
            })
            .catch(() => setMessage({ text: t('common.errorGeneric'), ok: false }));
        },
      },
    ]);
  };

  return (
    <Card>
      <AppText variant="bodyStrong">{t('notes.title')}</AppText>
      <AppText variant="caption" tone="secondary">
        {t(HINTS[entityType])}
      </AppText>
      <TextField
        value={value}
        onChangeText={(v) => {
          setDraft(v);
          setMessage(null);
        }}
        placeholder={t('notes.placeholder')}
        accessibilityLabel={t('notes.title')}
        multiline
        maxLength={NOTE_MAX_LENGTH}
        testID="note-input"
        // Long notes scroll inside the field, so the caret never goes under the keyboard
        style={styles.input}
        scrollEnabled
        onFocus={() => {
          focused.current = true;
          // After the keyboard has moved the screen
          setTimeout(() => keepInView(true), 300);
        }}
        onBlur={() => {
          focused.current = false;
        }}
        onContentSizeChange={() => keepInView(false)}
      />
      <AppText variant="caption" tone="secondary">
        {t('notes.length', { n: value.length, max: NOTE_MAX_LENGTH })}
      </AppText>
      <View style={styles.actions}>
        <Button
          label={t('notes.save')}
          onPress={() => void save()}
          loading={busy}
          disabled={!changed || value.trim().length === 0}
          style={styles.flex}
        />
        {note ? (
          <Button label={t('notes.delete')} variant="ghost" onPress={remove} style={styles.flex} />
        ) : null}
      </View>
      {message ? (
        <AppText variant="caption" tone={message.ok ? 'link' : 'danger'}>
          {message.text}
        </AppText>
      ) : null}
      {note ? (
        <Button
          label={t('coach.share')}
          variant="ghost"
          onPress={() =>
            router.push({ pathname: '/coach/[id]', params: { id: 'new', prefill: note.body } })
          }
        />
      ) : null}
      <AppText variant="caption" tone="secondary">
        {t('notes.private')}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  input: { minHeight: 96, maxHeight: 200, textAlignVertical: 'top' },
  flex: { flex: 1 },
});
