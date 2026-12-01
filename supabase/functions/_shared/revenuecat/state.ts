// RevenueCat customer state -> Daily Edge store state (pure). Never trusts a webhook payload:
// the state comes from the REST API v2 (subscriptions and one-time purchases of the customer).
export const LIFETIME_PRODUCT = 'de_premium_lifetime';

export type RcSubscription = {
  product_id: string | null;
  status: string;
  gives_access: boolean;
  auto_renewal_status?: string | null;
  current_period_ends_at?: number | null;
  entitlements?: { items?: { lookup_key?: string }[] } | null;
};
export type RcPurchase = {
  product_id: string | null;
  status: string;
  entitlements?: { items?: { lookup_key?: string }[] } | null;
};

export type StoreState =
  | { active: false }
  | {
      active: true;
      plan: 'standard' | 'premium';
      status: 'active' | 'canceled' | 'grace';
      product_id: string;
      period_end: string | null;
      lifetime: boolean;
    };

// Store identifiers: App Store "de_premium_annual"; Google Play "de_premium_annual:annual"
export function baseProductId(storeIdentifier: string | null | undefined): string {
  return (storeIdentifier ?? '').split(':')[0] ?? '';
}

function planOf(productId: string, lookupKeys: string[]): 'standard' | 'premium' | null {
  if (productId.startsWith('de_premium')) return 'premium';
  if (productId.startsWith('de_standard')) return 'standard';
  if (lookupKeys.includes('premium')) return 'premium';
  if (lookupKeys.includes('standard')) return 'standard';
  return null;
}

const keysOf = (e: RcSubscription['entitlements']) =>
  (e?.items ?? []).map((i) => i.lookup_key ?? '').filter(Boolean);

// productIds: RevenueCat product id -> store identifier (the subscription objects carry the
// RevenueCat id only)
export function storeStateFrom(
  subscriptions: RcSubscription[],
  purchases: RcPurchase[],
  productIds: Map<string, string>,
): StoreState {
  const storeId = (rcId: string | null) => baseProductId(productIds.get(rcId ?? '') ?? rcId);

  // Founders: a one-time purchase owned (not refunded) wins
  const lifetime = purchases.find(
    (p) => p.status === 'owned' && storeId(p.product_id) === LIFETIME_PRODUCT,
  );
  if (lifetime) {
    return {
      active: true,
      plan: 'premium',
      status: 'active',
      product_id: LIFETIME_PRODUCT,
      period_end: null,
      lifetime: true,
    };
  }

  const candidates = subscriptions
    .filter((s) => s.gives_access)
    .map((s) => {
      const product = storeId(s.product_id);
      return { s, product, plan: planOf(product, keysOf(s.entitlements)) };
    })
    .filter((c): c is typeof c & { plan: 'standard' | 'premium' } => c.plan !== null)
    // Premium first, then the latest end of period
    .sort(
      (a, b) =>
        (a.plan === 'premium' ? 0 : 1) - (b.plan === 'premium' ? 0 : 1) ||
        (b.s.current_period_ends_at ?? 0) - (a.s.current_period_ends_at ?? 0),
    );
  const best = candidates[0];
  if (!best) return { active: false };
  const status =
    best.s.status === 'in_grace_period' || best.s.status === 'in_billing_retry'
      ? 'grace'
      : best.s.auto_renewal_status === 'will_not_renew'
        ? 'canceled'
        : 'active';
  return {
    active: true,
    plan: best.plan,
    status,
    product_id: best.product,
    period_end: best.s.current_period_ends_at
      ? new Date(best.s.current_period_ends_at).toISOString()
      : null,
    lifetime: false,
  };
}

// Webhook: the Daily Edge users concerned by an event (app user ids are Supabase user ids)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function usersOfEvent(event: {
  app_user_id?: string | null;
  original_app_user_id?: string | null;
  aliases?: string[] | null;
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
}): string[] {
  const ids = [
    event.app_user_id,
    event.original_app_user_id,
    ...(event.aliases ?? []),
    ...(event.transferred_from ?? []),
    ...(event.transferred_to ?? []),
  ].filter((id): id is string => typeof id === 'string' && UUID.test(id));
  return [...new Set(ids.map((id) => id.toLowerCase()))];
}
