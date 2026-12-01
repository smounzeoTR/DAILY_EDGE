import { describe, expect, it } from 'vitest';

import {
  annualSavingsPercent,
  daysLeft,
  DEMO_PRICES,
  formatPrice,
  priceOf,
  subscriptionLabel,
} from './pricing';

const base = {
  entitlement: 'premium' as const,
  plan: 'premium' as const,
  status: 'active',
  provider: 'revenuecat',
  store_product_id: 'de_premium_annual',
  trial_ends_at: null,
  current_period_end: '2027-12-01T00:00:00Z',
  lifetime: false,
  beta_until: null,
};
const NOW = new Date('2026-12-01T10:00:00Z');

describe('subscription pricing', () => {
  it('annual saving computed from the store prices', () => {
    expect(annualSavingsPercent(7.99, 69)).toBe(28);
    expect(annualSavingsPercent(14.99, 119)).toBe(34);
    expect(annualSavingsPercent(10, 130)).toBe(0);
    expect(annualSavingsPercent(0, 69)).toBe(0);
  });

  it('prices are looked up, never hard-coded in screens', () => {
    expect(priceOf(DEMO_PRICES, 'premium', 'annual')?.introAmount).toBe(79);
    expect(priceOf(DEMO_PRICES, 'standard', 'lifetime')).toBeNull();
  });

  it('formats prices in the user language', () => {
    expect(formatPrice(69, 'EUR', 'fr').replace(/\s/g, ' ')).toBe('69 €');
    expect(formatPrice(7.99, 'EUR', 'en')).toBe('€7.99');
  });

  it('days left are counted, never invented', () => {
    expect(daysLeft('2026-12-03T10:00:00Z', NOW)).toBe(2);
    expect(daysLeft('2026-12-01T09:00:00Z', NOW)).toBe(0);
    expect(daysLeft(null, NOW)).toBeNull();
  });

  it('labels each kind of subscription', () => {
    expect(subscriptionLabel({ ...base, entitlement: 'none' }, NOW)).toEqual({ kind: 'none' });
    expect(
      subscriptionLabel(
        { ...base, status: 'trialing', trial_ends_at: '2026-12-10T00:00:00Z' },
        NOW,
      ),
    ).toEqual({ kind: 'trial', until: '2026-12-10T00:00:00Z' });
    expect(subscriptionLabel({ ...base, lifetime: true, current_period_end: null }, NOW)).toEqual({
      kind: 'lifetime',
    });
    expect(
      subscriptionLabel({ ...base, status: 'expired', beta_until: '2027-01-31T22:59:59Z' }, NOW),
    ).toEqual({ kind: 'beta', until: '2027-01-31T22:59:59Z' });
    expect(subscriptionLabel({ ...base, status: 'canceled' }, NOW)).toMatchObject({
      kind: 'paid',
      period: 'annual',
      canceled: true,
    });
  });
});

describe('store products', () => {
  it('plan and period from the store identifier', async () => {
    const { planOfProduct } = await import('./pricing');
    expect(planOfProduct('de_premium_annual')).toEqual({ plan: 'premium', period: 'annual' });
    expect(planOfProduct('de_standard_monthly:monthly')).toEqual({
      plan: 'standard',
      period: 'monthly',
    });
    expect(planOfProduct('de_premium_lifetime')).toEqual({ plan: 'premium', period: 'lifetime' });
    expect(planOfProduct('de_standard_lifetime')).toBeNull();
    expect(planOfProduct('other')).toBeNull();
  });
});
