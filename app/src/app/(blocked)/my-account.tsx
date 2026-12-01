// What stays available without a subscription: consents, data export, account deletion, sign-out.
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { SplashView } from '@/components/SplashView';
import { AppText, Button, Card, Screen } from '@/components/ui';
import { ConsentSwitch } from '@/features/settings/ConsentSwitch';
import { exportAndShare } from '@/features/settings/exportData';
import { useAuth, useUserId } from '@/lib/auth/AuthProvider';
import type { Database } from '@/lib/database.types';
import { queryKeys, useProfile } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { spacing } from '@/theme';

type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export default function MyAccount() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const profile = useProfile(userId).data;
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!profile) return <SplashView />;

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
  const update = async (patch: ProfileUpdate) => {
    const { error } = await supabase.from('profiles').update(patch).eq('user_id', userId);
    if (error) setMessage({ text: t('common.errorGeneric'), ok: false });
    await refresh();
  };
  const exportData = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await exportAndShare();
    } catch {
      setMessage({ text: t('settings.exportError'), ok: false });
    }
    setBusy(false);
  };
  const requestDeletion = () => {
    Alert.alert(t('settings.deleteTitle'), t('settings.deleteBody'), [
      { text: t('settings.deleteKeep'), style: 'cancel' },
      {
        text: t('settings.deleteContinue'),
        style: 'destructive',
        onPress: () =>
          Alert.alert(t('settings.deleteConfirmTitle'), t('settings.deleteConfirmBody'), [
            { text: t('settings.deleteKeep'), style: 'cancel' },
            {
              text: t('settings.deleteConfirm'),
              style: 'destructive',
              onPress: () => void supabase.rpc('request_account_deletion').then(refresh),
            },
          ]),
      },
    ]);
  };

  return (
    <Screen
      scroll
      footer={<Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />}
    >
      <View style={styles.top}>
        <AppText variant="title" accessibilityRole="header">
          {t('blocked.accountTitle')}
        </AppText>
      </View>
      <Card>
        <AppText variant="bodyStrong">{t('settings.consents')}</AppText>
        <ConsentSwitch
          title={t('onboarding.consent.checkinTitle')}
          body={t('onboarding.consent.checkinBody')}
          value={profile.consent_checkin}
          onChange={(v) => void update({ consent_checkin: v })}
        />
        <ConsentSwitch
          title={t('onboarding.consent.aiTitle')}
          body={t('onboarding.consent.aiBody')}
          value={profile.consent_ai}
          onChange={(v) => void update({ consent_ai: v })}
        />
        <ConsentSwitch
          title={t('onboarding.consent.analyticsTitle')}
          body={t('onboarding.consent.analyticsBody')}
          value={profile.consent_analytics}
          onChange={(v) => void update({ consent_analytics: v })}
        />
      </Card>
      <Card>
        <AppText variant="bodyStrong">{t('settings.data')}</AppText>
        <AppText variant="caption" tone="secondary">
          {t('settings.exportBody')}
        </AppText>
        <Button
          label={t('settings.export')}
          variant="secondary"
          onPress={() => void exportData()}
          loading={busy}
        />
        <Button label={t('settings.delete')} variant="ghost" onPress={requestDeletion} />
      </Card>
      {message ? <AppText tone={message.ok ? 'link' : 'danger'}>{message.text}</AppText> : null}
      <Button label={t('today.signOut')} variant="ghost" onPress={() => void signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { paddingTop: spacing.lg } });
