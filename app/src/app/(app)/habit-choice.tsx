// After a move to Standard: the user chooses the habits to keep (up to 3); the others stay
// paused, never deleted, and come back with Premium.
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { SplashView } from '@/components/SplashView';
import { AppText, Button, Card, Screen } from '@/components/ui';
import { resolveLanguage } from '@/i18n/language';
import { habitText } from '@/i18n/localize';
import { useUserId } from '@/lib/auth/AuthProvider';
import { subscriptionKey, useAllHabits, useSubscription } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme';

export default function HabitChoice() {
  const { t, i18n } = useTranslation();
  const language = resolveLanguage(i18n.language);
  const { colors } = useTheme();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const habits = useAllHabits(userId);
  const subscription = useSubscription(userId).data;
  const [picked, setPicked] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!habits.data || !subscription) return <SplashView />;

  const limit = subscription.habit_limit;
  const choices = habits.data.filter((h) => h.active || h.paused_reason === 'plan_limit');
  const kept = picked ?? choices.filter((h) => h.active).map((h) => h.id);
  const toggle = (id: string) => {
    setError(null);
    if (kept.includes(id)) setPicked(kept.filter((k) => k !== id));
    else if (kept.length < limit) setPicked([...kept, id]);
    else setError(t('habitChoice.limit', { count: limit }));
  };
  const save = async () => {
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('choose_kept_habits', { p_habit_ids: kept });
    setBusy(false);
    if (rpcError) {
      setError(t('common.errorGeneric'));
      return;
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: subscriptionKey(userId) }),
      queryClient.invalidateQueries({ queryKey: ['allHabits', userId] }),
      queryClient.invalidateQueries({ queryKey: ['userHabits', userId] }),
    ]);
    router.back();
  };

  return (
    <Screen
      scroll
      footer={
        <Button
          label={t('habitChoice.save', { count: kept.length })}
          onPress={() => void save()}
          loading={busy}
          disabled={kept.length === 0}
        />
      }
    >
      <View style={styles.top}>
        <AppText variant="title" accessibilityRole="header">
          {t('habitChoice.title', { count: limit })}
        </AppText>
        <AppText tone="secondary">{t('habitChoice.body', { count: limit })}</AppText>
      </View>
      {choices.map((h) => {
        const title = habitText(h.title, h.template, 'title', language);
        const on = kept.includes(h.id);
        return (
          <Pressable
            key={h.id}
            accessibilityRole="switch"
            accessibilityState={{ checked: on }}
            accessibilityLabel={title}
            onPress={() => toggle(h.id)}
          >
            <Card>
              <View style={styles.row}>
                <AppText variant="bodyStrong" style={styles.flex}>
                  {title}
                </AppText>
                <Switch
                  value={on}
                  onValueChange={() => toggle(h.id)}
                  trackColor={{ true: colors.primary, false: colors.border }}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                />
              </View>
            </Card>
          </Pressable>
        );
      })}
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <AppText variant="caption" tone="secondary">
        {t('habitChoice.note')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: spacing.lg, gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});
