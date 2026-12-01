// Shared by revenuecat-webhook and sync-subscription: read the customer state from RevenueCat,
// then apply it to subscriptions (apply_store_state). Never trusts an event's content.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../database.types.ts';
import { denoEnv } from '../ops/env.ts';
import { RevenueCatClient } from './client.ts';
import { storeStateFrom, type StoreState } from './state.ts';

type Client = SupabaseClient<Database>;

export function revenueCatFromEnv(): RevenueCatClient | null {
  const key = denoEnv('REVENUECAT_SECRET_API_KEY');
  const project = denoEnv('REVENUECAT_PROJECT_ID');
  if (!key || !project) return null;
  return new RevenueCatClient({ base: denoEnv('REVENUECAT_API_BASE'), project, key });
}

export async function syncUser(
  db: Client,
  rc: RevenueCatClient,
  userId: string,
): Promise<{ state: StoreState; entitlement: string }> {
  const [customer, productIds] = await Promise.all([rc.customerState(userId), rc.productIds()]);
  const state: StoreState = customer.exists
    ? storeStateFrom(customer.subscriptions, customer.purchases, productIds)
    : { active: false };
  const { data, error } = await db.rpc('apply_store_state', {
    p_user_id: userId,
    p_state: state,
  });
  if (error) throw error;
  await db.rpc('mark_store_synced', { p_user_id: userId });
  return { state, entitlement: (data as { entitlement: string }).entitlement };
}
