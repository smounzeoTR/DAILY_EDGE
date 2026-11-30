// Entry of a blocked account: choose a plan, or reach what stays available.
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui';
import { SubscriptionScreen } from '@/features/subscription/SubscriptionScreen';
import { spacing } from '@/theme';

export default function ChoosePlan() {
  const { t } = useTranslation();
  return (
    <View style={styles.fill}>
      <SubscriptionScreen mode="blocked" />
      <View style={styles.bar}>
        <Button
          label={t('blocked.notes')}
          variant="ghost"
          onPress={() => router.push('/my-notes')}
        />
        <Button
          label={t('blocked.account')}
          variant="ghost"
          onPress={() => router.push('/my-account')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});
