import { describe, expect, it } from 'vitest';

import { baseProductId, storeStateFrom, usersOfEvent, type RcSubscription } from './state.ts';

const ids = new Map([
  ['prod_std_m', 'de_standard_monthly'],
  ['prod_prem_a', 'de_premium_annual'],
  ['prod_prem_a_play', 'de_premium_annual:annual'],
  ['prod_life', 'de_premium_lifetime'],
]);
const END = Date.parse('2027-12-01T00:00:00Z');
const sub = (patch: Partial<RcSubscription>): RcSubscription => ({
  product_id: 'prod_prem_a',
  status: 'active',
  gives_access: true,
  auto_renewal_status: 'will_renew',
  current_period_ends_at: END,
  ...patch,
});

describe('RevenueCat state -> Daily Edge right', () => {
  it('no access: inactive (trial or admin grant left untouched by the server)', () => {
    expect(storeStateFrom([sub({ gives_access: false, status: 'expired' })], [], ids)).toEqual({
      active: false,
    });
  });

  it('premium annual, renewing', () => {
    expect(storeStateFrom([sub({})], [], ids)).toEqual({
      active: true,
      plan: 'premium',
      status: 'active',
      product_id: 'de_premium_annual',
      period_end: '2027-12-01T00:00:00.000Z',
      lifetime: false,
    });
  });

  it('Google Play identifiers carry a base plan', () => {
    expect(baseProductId('de_premium_annual:annual')).toBe('de_premium_annual');
    expect(storeStateFrom([sub({ product_id: 'prod_prem_a_play' })], [], ids)).toMatchObject({
      product_id: 'de_premium_annual',
    });
  });

  it('canceled keeps access to the end of the period; billing issue is a grace', () => {
    expect(storeStateFrom([sub({ auto_renewal_status: 'will_not_renew' })], [], ids)).toMatchObject(
      {
        status: 'canceled',
      },
    );
    expect(storeStateFrom([sub({ status: 'in_billing_retry' })], [], ids)).toMatchObject({
      status: 'grace',
    });
  });

  it('premium wins over standard (product change in progress)', () => {
    const state = storeStateFrom(
      [sub({ product_id: 'prod_std_m', current_period_ends_at: END + 1 }), sub({})],
      [],
      ids,
    );
    expect(state).toMatchObject({ plan: 'premium' });
  });

  it('Founders lifetime purchase wins, a refunded one does not', () => {
    expect(
      storeStateFrom(
        [sub({ product_id: 'prod_std_m' })],
        [{ product_id: 'prod_life', status: 'owned' }],
        ids,
      ),
    ).toMatchObject({ plan: 'premium', lifetime: true, period_end: null });
    expect(storeStateFrom([], [{ product_id: 'prod_life', status: 'refunded' }], ids)).toEqual({
      active: false,
    });
  });

  it('users of an event: Supabase ids only, transfers included, no duplicates', () => {
    expect(
      usersOfEvent({
        app_user_id: '6FB12EF2-BC26-4889-BA85-1467CFF26F20',
        original_app_user_id: '$RCAnonymousID:abc',
        aliases: ['6fb12ef2-bc26-4889-ba85-1467cff26f20'],
        transferred_to: ['00000000-0000-0000-0000-0000000000a1'],
      }),
    ).toEqual(['6fb12ef2-bc26-4889-ba85-1467cff26f20', '00000000-0000-0000-0000-0000000000a1']);
  });
});
