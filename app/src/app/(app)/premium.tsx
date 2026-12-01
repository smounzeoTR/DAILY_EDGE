// Why an area is reserved to Premium, with a way to see the plans (never a silent removal).
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components/ui';
import { PremiumBadge, type PremiumFeature } from '@/features/subscription/PremiumNotice';
import { spacing } from '@/theme';

const FEATURES: readonly PremiumFeature[] = [
  'habits',
  'programs',
  'habitNotes',
  'progress',
  'review',
  'coach',
  'content',
];

export default function PremiumExplainer() {
  const { t } = useTranslation();
  const { feature } = useLocalSearchParams<{ feature?: string }>();
  const current = FEATURES.find((f) => f === feature) ?? 'content';
  return (
    <Screen
      scroll
      footer={
        <View style={styles.footer}>
          <Button label={t('premium.seePlans')} onPress={() => router.replace('/plans')} />
          <Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />
        </View>
      }
    >
      <View style={styles.top}>
        <PremiumBadge />
        <AppText variant="title" accessibilityRole="header">
          {t(`premium.features.${current}.title`)}
        </AppText>
        <AppText tone="body">{t(`premium.features.${current}.body`)}</AppText>
      </View>
      <Card>
        <AppText variant="bodyStrong">{t('premium.alsoTitle')}</AppText>
        {FEATURES.filter((f) => f !== current).map((f) => (
          <AppText key={f} variant="caption" tone="secondary">
            {`• ${t(`premium.features.${f}.short`)}`}
          </AppText>
        ))}
      </Card>
      <AppText variant="caption" tone="secondary">
        {t('premium.nothingLost')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: spacing.lg, gap: spacing.sm },
  footer: { gap: spacing.sm },
});
