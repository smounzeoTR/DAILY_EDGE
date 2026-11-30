// Premium-only area: a discreet badge and an explanation, never a feature that silently disappears.
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

export type PremiumFeature =
  'habits' | 'programs' | 'habitNotes' | 'progress' | 'review' | 'coach' | 'content';

export function PremiumBadge() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
      <AppText variant="caption" tone="link">
        {t('premium.badge')}
      </AppText>
    </View>
  );
}

export function PremiumNotice({ feature }: { feature: PremiumFeature }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('premium.badge')}. ${t(`premium.features.${feature}.short`)} ${t('premium.learnMore')}`}
      onPress={() => router.push({ pathname: '/premium', params: { feature } })}
    >
      <Card>
        <View style={styles.row}>
          <PremiumBadge />
        </View>
        <AppText tone="body">{t(`premium.features.${feature}.short`)}</AppText>
        <AppText variant="caption" tone="link">
          {t('premium.learnMore')}
        </AppText>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.badge,
  },
  row: { flexDirection: 'row' },
});
