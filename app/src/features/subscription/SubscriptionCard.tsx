// Settings > "Mon abonnement": plan, status and end date, change plan, manage in the store, restore.
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform } from 'react-native';

import { AppText, Button, Card } from '@/components/ui';
import { useUserId } from '@/lib/auth/AuthProvider';
import type { MySubscription } from '@/lib/queries';

import { subscriptionLabel } from './pricing';
import { restorePurchases } from './store';

const MANAGE_URL = Platform.select({
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions',
  default: 'https://apps.apple.com/account/subscriptions',
});

export function SubscriptionCard({ subscription }: { subscription: MySubscription }) {
  const { t, i18n } = useTranslation();
  const [message, setMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const userId = useUserId();
  const date = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'fr-FR') : '';
  const label = subscriptionLabel(subscription, new Date());
  const line = (() => {
    switch (label.kind) {
      case 'trial':
        return t('subscription.status.trial', { date: date(label.until) });
      case 'beta':
        return t('subscription.status.beta', { date: date(label.until) });
      case 'lifetime':
        return t('subscription.status.lifetime');
      case 'admin':
        return label.until
          ? t('subscription.status.admin', { date: date(label.until) })
          : t('subscription.status.adminNoEnd');
      case 'paid':
        return t(label.canceled ? 'subscription.status.paidCanceled' : 'subscription.status.paid', {
          plan: t(`subscription.${label.plan}.name`),
          period: label.period ? t(`subscription.${label.period}`) : '',
          date: date(label.until),
        });
      default:
        return t('subscription.status.none');
    }
  })();
  const fromStore = subscription.provider === 'revenuecat';
  return (
    <Card>
      <AppText variant="bodyStrong">{t('subscription.mine')}</AppText>
      <AppText tone="body">{line}</AppText>
      {!subscription.lifetime ? (
        <Button
          label={t('subscription.change')}
          variant="secondary"
          onPress={() => router.push('/plans')}
        />
      ) : null}
      {fromStore ? (
        <Button
          label={t('subscription.manageMine')}
          variant="ghost"
          onPress={() => void Linking.openURL(MANAGE_URL)}
        />
      ) : null}
      <Button
        label={t('subscription.restore')}
        variant="ghost"
        onPress={() =>
          void restorePurchases(queryClient, userId)
            .then((r) =>
              setMessage(
                t(r === 'done' ? 'subscription.restored' : 'subscription.restoreUnavailable'),
              ),
            )
            .catch(() => setMessage(t('subscription.restoreFailed')))
        }
      />
      {message ? (
        <AppText variant="caption" tone="secondary">
          {message}
        </AppText>
      ) : null}
    </Card>
  );
}
