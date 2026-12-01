// Subscription screen: two plans (annual preselected, saving computed from the store prices),
// "Janvier 1 %" and Founders offers only when the server says so, restore, mandatory mentions.
// mode "blocked": shown when the trial is over without a subscription (lot 11a).
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Chip, Screen } from '@/components/ui';
import { legalUrl } from '@/features/legal/links';
import { useUserId } from '@/lib/auth/AuthProvider';
import { track } from '@/lib/analytics';
import { useAppFlags, useSubscriptionOffers } from '@/lib/queries';
import { radius, spacing, useTheme } from '@/theme';

import {
  annualSavingsPercent,
  formatPrice,
  priceOf,
  type Period,
  type Plan,
  type StorePrice,
} from './pricing';
import { purchase, restorePurchases, useStoreCatalog } from './store';

const FEATURES: Record<Plan, readonly string[]> = {
  standard: ['ritual', 'guide', 'habits3', 'program', 'library', 'progress7', 'review', 'notes'],
  premium: [
    'allStandard',
    'habits6',
    'programs',
    'newContent',
    'progressFull',
    'reviewAi',
    'aiPlan',
    'coach',
  ],
};
const legalBase = process.env.EXPO_PUBLIC_LEGAL_BASE_URL;
const MANAGE_URL =
  Platform.OS === 'android'
    ? 'https://play.google.com/store/account/subscriptions'
    : 'https://apps.apple.com/account/subscriptions';

function PlanCard({
  plan,
  price,
  monthly,
  selected,
  onSelect,
  language,
}: {
  plan: Plan;
  price: StorePrice | null;
  monthly: StorePrice | null;
  selected: boolean;
  onSelect: () => void;
  language: string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (!price) return null;
  const amount = price.priceString ?? formatPrice(price.amount, price.currency, language);
  const saving =
    price.period === 'annual' && monthly ? annualSavingsPercent(monthly.amount, price.amount) : 0;
  const priceLine = t(
    price.period === 'annual' ? 'subscription.perYear' : 'subscription.perMonth',
    {
      price: amount,
    },
  );
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${t(`subscription.${plan}.name`)}, ${priceLine}${
        saving > 0 ? `, ${t('subscription.saving', { percent: saving })}` : ''
      }`}
      onPress={onSelect}
      style={[
        styles.plan,
        { borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.card },
      ]}
    >
      <View style={styles.planHead}>
        <AppText variant="subtitle">{t(`subscription.${plan}.name`)}</AppText>
        {saving > 0 ? (
          <View style={[styles.saving, { backgroundColor: colors.primarySoft }]}>
            <AppText variant="caption" tone="link">
              {t('subscription.saving', { percent: saving })}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="bodyStrong">{priceLine}</AppText>
      {FEATURES[plan].map((f) => (
        <AppText key={f} variant="caption" tone="secondary">
          {`• ${t(`subscription.${plan}.features.${f}` as 'subscription.standard.features.ritual')}`}
        </AppText>
      ))}
    </Pressable>
  );
}

export function SubscriptionScreen({ mode }: { mode: 'blocked' | 'choose' }) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const userId = useUserId();
  const queryClient = useQueryClient();
  const offers = useSubscriptionOffers(userId).data;
  const flags = useAppFlags().data;
  const { prices, demo, catalog, isPending: storeLoading, isError: storeError } = useStoreCatalog();
  const [period, setPeriod] = useState<Period>('annual');
  const [plan, setPlan] = useState<Plan>('premium');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const buy = async (price: StorePrice | null) => {
    if (!price) return;
    setBusy(price.productId);
    setMessage(null);
    try {
      const result = await purchase(price, {
        demoAllowed: flags?.allow_plan_toggle === true,
        userId,
        queryClient,
        catalog,
      });
      if (result === 'cancelled') return;
      if (result === 'unavailable') {
        setMessage({ text: t('subscription.storeUnavailable'), ok: false });
      } else {
        track('premium_enabled', { plan: price.plan, period: price.period });
        setMessage({ text: t('subscription.thanks'), ok: true });
        if (mode === 'choose') router.back();
      }
    } catch {
      setMessage({ text: t('common.errorGeneric'), ok: false });
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy('restore');
    setMessage(null);
    try {
      const result = await restorePurchases(queryClient, userId);
      setMessage({
        text: t(result === 'done' ? 'subscription.restored' : 'subscription.restoreUnavailable'),
        ok: result === 'done',
      });
    } catch {
      setMessage({ text: t('subscription.restoreFailed'), ok: false });
    }
    setBusy(null);
  };

  const selected = priceOf(prices, plan, period);
  const annualPremium = priceOf(prices, 'premium', 'annual');
  const lifetime = priceOf(prices, 'premium', 'lifetime');
  // Founders while a store subscription runs: the lifetime purchase does not cancel it
  const buyLifetime = () => {
    if (!lifetime) return;
    if (!offers?.founders.has_running_subscription) {
      void buy(lifetime);
      return;
    }
    Alert.alert(t('subscription.founders.runningTitle'), t('subscription.founders.cancelRunning'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('subscription.manage'), onPress: () => void Linking.openURL(MANAGE_URL) },
      { text: t('subscription.founders.continue'), onPress: () => void buy(lifetime) },
    ]);
  };
  const periodLabel = (p: StorePrice | null) =>
    p ? t(p.period === 'annual' ? 'subscription.periodYear' : 'subscription.periodMonth') : '';
  const open = (page: 'terms' | 'sales' | 'privacy') =>
    void WebBrowser.openBrowserAsync(legalUrl(page, language, legalBase));

  return (
    <Screen
      scroll
      footer={
        mode === 'choose' ? (
          <Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />
        ) : undefined
      }
    >
      <View style={styles.top}>
        <AppText variant="title" accessibilityRole="header">
          {t(mode === 'blocked' ? 'subscription.blockedTitle' : 'subscription.title')}
        </AppText>
        <AppText tone="secondary">
          {t(mode === 'blocked' ? 'subscription.blockedBody' : 'subscription.intro')}
        </AppText>
      </View>

      <View style={styles.chips} accessibilityRole="radiogroup">
        <Chip
          label={t('subscription.annual')}
          selected={period === 'annual'}
          onPress={() => setPeriod('annual')}
        />
        <Chip
          label={t('subscription.monthly')}
          selected={period === 'monthly'}
          onPress={() => setPeriod('monthly')}
        />
      </View>

      {(['standard', 'premium'] as const).map((p) => (
        <PlanCard
          key={p}
          plan={p}
          price={priceOf(prices, p, period)}
          monthly={priceOf(prices, p, 'monthly')}
          selected={plan === p}
          onSelect={() => setPlan(p)}
          language={language}
        />
      ))}

      {offers?.launch_offer.available && annualPremium?.introAmount !== undefined ? (
        <Card>
          <AppText variant="bodyStrong">{t('subscription.launch.title')}</AppText>
          <AppText tone="body">
            {t('subscription.launch.body', {
              intro:
                annualPremium.introPriceString ??
                formatPrice(annualPremium.introAmount, annualPremium.currency, language),
              price:
                annualPremium.priceString ??
                formatPrice(annualPremium.amount, annualPremium.currency, language),
            })}
          </AppText>
        </Card>
      ) : null}
      {storeLoading ? <AppText tone="secondary">{t('subscription.storeLoading')}</AppText> : null}
      {storeError ? <AppText tone="danger">{t('subscription.storeError')}</AppText> : null}

      <Button
        label={t('subscription.cta', {
          plan: t(`subscription.${plan}.name`),
          period: t(period === 'annual' ? 'subscription.annual' : 'subscription.monthly'),
        })}
        onPress={() => void buy(selected)}
        loading={busy === selected?.productId}
        disabled={busy !== null || !selected}
      />
      {selected ? (
        <AppText variant="caption" tone="secondary">
          {t('subscription.terms', {
            price:
              selected.priceString ?? formatPrice(selected.amount, selected.currency, language),
            period: periodLabel(selected),
            store: t(
              Platform.OS === 'android' ? 'subscription.storeGoogle' : 'subscription.storeApple',
            ),
          })}
        </AppText>
      ) : null}

      {offers?.founders.available && lifetime ? (
        <Card>
          <AppText variant="bodyStrong">{t('subscription.founders.title')}</AppText>
          <AppText tone="body">
            {t('subscription.founders.body', {
              price:
                lifetime.priceString ?? formatPrice(lifetime.amount, lifetime.currency, language),
            })}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {t('subscription.founders.remaining', {
              count: offers.founders.remaining,
              places: offers.founders.places,
            })}
          </AppText>
          {offers.founders.has_running_subscription ? (
            <AppText variant="caption" tone="danger">
              {t('subscription.founders.cancelRunning')}
            </AppText>
          ) : null}
          <Button
            label={t('subscription.founders.cta')}
            variant="secondary"
            onPress={buyLifetime}
            loading={busy === lifetime.productId}
            disabled={busy !== null}
          />
        </Card>
      ) : null}

      {message ? <AppText tone={message.ok ? 'link' : 'danger'}>{message.text}</AppText> : null}

      <Button
        label={t('subscription.restore')}
        variant="ghost"
        onPress={() => void restore()}
        loading={busy === 'restore'}
        disabled={busy !== null}
      />

      <AppText variant="caption" tone="secondary">
        {t('subscription.legal')}
      </AppText>
      <View style={styles.links}>
        <Pressable accessibilityRole="link" hitSlop={8} onPress={() => open('terms')}>
          <AppText variant="caption" tone="link" style={styles.link}>
            {t('legal.terms')}
          </AppText>
        </Pressable>
        <Pressable accessibilityRole="link" hitSlop={8} onPress={() => open('sales')}>
          <AppText variant="caption" tone="link" style={styles.link}>
            {t('legal.sales')}
          </AppText>
        </Pressable>
        <Pressable accessibilityRole="link" hitSlop={8} onPress={() => open('privacy')}>
          <AppText variant="caption" tone="link" style={styles.link}>
            {t('legal.privacy')}
          </AppText>
        </Pressable>
      </View>
      {demo ? (
        <AppText variant="caption" tone="secondary">
          {t('subscription.demoNote')}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: spacing.lg, gap: spacing.xs },
  chips: { flexDirection: 'row', gap: spacing.sm },
  plan: { borderWidth: 2, borderRadius: radius.card, padding: spacing.lg, gap: spacing.xs },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  saving: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.badge },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  link: { textDecorationLine: 'underline' },
});
