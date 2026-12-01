// Store access for the subscription screen. With a RevenueCat key for the platform: prices and
// purchases from the App Store / Google Play (revenuecat.ts). Without (local, Maestro): the
// demonstration store (demonstration prices, dev_subscribe allowed by allow_plan_toggle).
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { subscriptionKey } from '@/lib/queries';
import { storage } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

import { DEMO_PRICES, type StorePrice } from './pricing';
import {
  buyPackage,
  identifyStoreUser,
  loadStoreCatalog,
  restoreStorePurchases,
  storeEnabled,
  syncSubscription,
  type StoreCatalog,
} from './revenuecat';

export { storeEnabled };

export function useStoreCatalog(): {
  prices: StorePrice[];
  demo: boolean;
  catalog: StoreCatalog | null;
  isPending: boolean;
  isError: boolean;
} {
  const query = useQuery({
    queryKey: ['storeCatalog'],
    enabled: storeEnabled,
    staleTime: 10 * 60 * 1000,
    queryFn: loadStoreCatalog,
  });
  if (!storeEnabled) {
    return { prices: DEMO_PRICES, demo: true, catalog: null, isPending: false, isError: false };
  }
  return {
    prices: query.data?.prices ?? [],
    demo: false,
    catalog: query.data ?? null,
    isPending: query.isPending,
    isError: query.isError,
  };
}

export type PurchaseResult = 'done' | 'cancelled' | 'unavailable';

export async function purchase(
  price: StorePrice,
  options: {
    demoAllowed: boolean;
    userId: string;
    queryClient: QueryClient;
    catalog: StoreCatalog | null;
  },
): Promise<PurchaseResult> {
  let result: PurchaseResult;
  if (storeEnabled) {
    const pkg = options.catalog?.packages.get(price.productId);
    if (!pkg) return 'unavailable';
    result = await buyPackage(pkg);
  } else {
    // Demonstration: the server records the subscription (refused outside local)
    if (!options.demoAllowed) return 'unavailable';
    const { error } = await supabase.rpc('dev_subscribe', {
      p_plan: price.plan,
      p_period: price.period,
    });
    if (error) throw error;
    result = 'done';
  }
  await options.queryClient.invalidateQueries({ queryKey: subscriptionKey(options.userId) });
  return result;
}

export async function restorePurchases(queryClient?: QueryClient, userId?: string) {
  if (!storeEnabled) return 'unavailable' as const;
  await restoreStorePurchases();
  if (queryClient && userId) {
    await queryClient.invalidateQueries({ queryKey: subscriptionKey(userId) });
  }
  return 'done' as const;
}

const SYNC_EVERY_MS = 24 * 60 * 60 * 1000;

// Signed-in user: identifies the store user, then asks a server sync when the last one is older
// than a day (the webhook is the main path; this covers a missed event)
export function useStoreSession(userId: string, queryClient: QueryClient) {
  useEffect(() => {
    if (!storeEnabled || !userId) return;
    void (async () => {
      try {
        await identifyStoreUser(userId);
        const key = `store.lastSync.${userId}`;
        const last = Number(storage.getItemSync(key) ?? 0);
        if (Date.now() - last < SYNC_EVERY_MS) return;
        await syncSubscription();
        storage.setItemSync(key, String(Date.now()));
        await queryClient.invalidateQueries({ queryKey: subscriptionKey(userId) });
      } catch {
        // Offline or store unavailable: the next start tries again
      }
    })();
  }, [userId, queryClient]);
}
