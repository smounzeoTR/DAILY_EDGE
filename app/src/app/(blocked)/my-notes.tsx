// The notebook stays readable without a subscription (writing needs a plan).
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SplashView } from '@/components/SplashView';
import { AppText, Button, Card, Screen } from '@/components/ui';
import { useUserId } from '@/lib/auth/AuthProvider';
import { useNotes } from '@/lib/queries';
import { spacing } from '@/theme';

export default function MyNotesReadOnly() {
  const { t, i18n } = useTranslation();
  const userId = useUserId();
  const notes = useNotes(userId);
  if (!notes.data) return <SplashView />;
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'fr-FR');
  return (
    <Screen
      scroll
      footer={<Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />}
    >
      <View style={styles.top}>
        <AppText variant="title" accessibilityRole="header">
          {t('blocked.notesTitle')}
        </AppText>
        <AppText tone="secondary">{t('blocked.notesIntro')}</AppText>
      </View>
      {notes.data.length === 0 ? <AppText tone="secondary">{t('notes.empty')}</AppText> : null}
      {notes.data.map((n) => (
        <Card key={n.id}>
          <AppText variant="caption" tone="secondary">
            {t(`notes.kindLabel.${n.entity_type}`)} · {date(n.updated_at)}
          </AppText>
          <AppText tone="body">{n.body}</AppText>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { paddingTop: spacing.lg, gap: spacing.xs } });
