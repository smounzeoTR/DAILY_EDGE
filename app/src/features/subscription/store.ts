// Store access for the subscription screen. Lot 11a: demonstration prices and purchases
// (local only, server switch allow_plan_toggle); lot 11b: RevenueCat offerings and purchases.
import type { QueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { subscriptionKey } from '@/lib/queries';

import { DEMO_PRICES, type StorePrice } from './pricing';

export function useStorePrices(): { prices: StorePrice[]; demo: boolean } {
  return { prices: DEMO_PRICES, demo: true };
}

export type PurchaseResult = 'done' | 'unavailable';

// Demonstration purchase: the server records the subscription (refused outside local)
export async function purchase(
  price: StorePrice,
  options: { demoAllowed: boolean; userId: string; queryClient: QueryClient },
): Promise<PurchaseResult> {
  if (!options.demoAllowed) return 'unavailable';
  const { error } = await supabase.rpc('dev_subscribe', {
    p_plan: price.plan,
    p_period: price.period,
  });
  if (error) throw error;
  await options.queryClient.invalidateQueries({ queryKey: subscriptionKey(options.userId) });
  return 'done';
}

// Restoring store purchases comes with the store integration (11b)
export async function restorePurchases(): Promise<PurchaseResult> {
  return 'unavailable';
}
