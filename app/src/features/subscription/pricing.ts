// Subscription screen rules (pure): prices come from the store (RevenueCat from lot 11b, a
// demonstration list in 11a), never written in the screens; savings are computed from them.
export type Plan = 'standard' | 'premium';
export type Period = 'monthly' | 'annual';

export type StorePrice = {
  plan: Plan;
  period: Period | 'lifetime';
  productId: string;
  // Amount in the store currency (e.g. 69 for 69 €)
  amount: number;
  currency: string;
  // Price as the store formats it (local currency and rules); preferred for display
  priceString?: string;
  // First-year price of a launch offer, only when the store says the user is eligible
  introAmount?: number;
  introPriceString?: string;
};

// Store product identifier -> plan and period (App Store; Google Play adds ":base-plan")
export function planOfProduct(
  productId: string,
): { plan: Plan; period: Period | 'lifetime' } | null {
  const id = productId.split(':')[0] ?? '';
  const m = /^de_(standard|premium)_(monthly|annual|lifetime)$/.exec(id);
  if (!m || (m[2] === 'lifetime' && m[1] !== 'premium')) return null;
  return { plan: m[1] as Plan, period: m[2] as Period | 'lifetime' };
}

export function priceOf(prices: StorePrice[], plan: Plan, period: Period | 'lifetime') {
  return prices.find((p) => p.plan === plan && p.period === period) ?? null;
}

// Saving of the annual price against 12 monthly payments, in whole percent (never negative)
export function annualSavingsPercent(monthly: number, annual: number): number {
  if (!(monthly > 0) || !(annual > 0)) return 0;
  return Math.max(0, Math.round(((monthly * 12 - annual) / (monthly * 12)) * 100));
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Whole days left before an instant (0 once passed); counted down, never invented
export function daysLeft(until: string | null, now: Date): number | null {
  if (!until) return null;
  const ms = new Date(until).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}

// What the "My subscription" line says
export type SubscriptionLabel =
  | { kind: 'trial'; until: string }
  | { kind: 'beta'; until: string }
  | { kind: 'lifetime' }
  | { kind: 'admin'; until: string | null }
  | { kind: 'paid'; plan: Plan; period: Period | null; until: string | null; canceled: boolean }
  | { kind: 'none' };

export function subscriptionLabel(
  s: {
    entitlement: 'premium' | 'standard' | 'none';
    plan: Plan;
    status: string;
    provider: string | null;
    store_product_id: string | null;
    trial_ends_at: string | null;
    current_period_end: string | null;
    lifetime: boolean;
    beta_until: string | null;
  },
  now: Date,
): SubscriptionLabel {
  if (s.entitlement === 'none') return { kind: 'none' };
  if (s.lifetime) return { kind: 'lifetime' };
  if (s.status === 'trialing' && s.trial_ends_at && new Date(s.trial_ends_at) > now) {
    return { kind: 'trial', until: s.trial_ends_at };
  }
  if (s.beta_until && new Date(s.beta_until) >= now && s.status !== 'active') {
    return { kind: 'beta', until: s.beta_until };
  }
  if (s.provider === 'admin') return { kind: 'admin', until: s.current_period_end };
  const period = s.store_product_id?.endsWith('_annual')
    ? 'annual'
    : s.store_product_id?.endsWith('_monthly')
      ? 'monthly'
      : null;
  return {
    kind: 'paid',
    plan: s.plan,
    period,
    until: s.current_period_end,
    canceled: s.status === 'canceled',
  };
}

// 11a: demonstration prices (local only), replaced by the store offerings in 11b
export const DEMO_PRICES: StorePrice[] = [
  {
    plan: 'standard',
    period: 'monthly',
    productId: 'de_standard_monthly',
    amount: 7.99,
    currency: 'EUR',
  },
  {
    plan: 'standard',
    period: 'annual',
    productId: 'de_standard_annual',
    amount: 69,
    currency: 'EUR',
  },
  {
    plan: 'premium',
    period: 'monthly',
    productId: 'de_premium_monthly',
    amount: 14.99,
    currency: 'EUR',
  },
  {
    plan: 'premium',
    period: 'annual',
    productId: 'de_premium_annual',
    amount: 119,
    currency: 'EUR',
    introAmount: 79,
  },
  {
    plan: 'premium',
    period: 'lifetime',
    productId: 'de_premium_lifetime',
    amount: 249,
    currency: 'EUR',
  },
];
