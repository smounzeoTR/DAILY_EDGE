// RevenueCat SDK (lot 11b): configured with the Supabase user id (never an anonymous user),
// prices and periods read from the store, purchases and restores synced to the server
// (sync-subscription). Without a platform key (local, Maestro), the demonstration store is used.
import { Platform } from 'react-native';
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  PURCHASES_ERROR_CODE,
  type PurchasesPackage,
} from 'react-native-purchases';

import { supabase } from '@/lib/supabase';

import { planOfProduct, type StorePrice } from './pricing';

const KEY =
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
    : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

export const storeEnabled = Boolean(KEY);

let configuredFor: string | null = null;

// Called with the signed-in user only. RevenueCat advises not to log out with custom ids (it would
// create an anonymous user): the next sign-in switches the user with logIn.
export async function identifyStoreUser(userId: string): Promise<void> {
  if (!KEY || configuredFor === userId) return;
  if (configuredFor === null) {
    Purchases.configure({ apiKey: KEY, appUserID: userId });
  } else {
    await Purchases.logIn(userId);
  }
  configuredFor = userId;
}

export type StoreCatalog = { prices: StorePrice[]; packages: Map<string, PurchasesPackage> };

// "default": the 4 subscriptions; "fondateurs": the lifetime purchase (shown only when the server
// says the account is eligible)
export async function loadStoreCatalog(): Promise<StoreCatalog> {
  const offerings = await Purchases.getOfferings();
  const packages = [
    ...(offerings.all.default?.availablePackages ?? []),
    ...(offerings.all.fondateurs?.availablePackages ?? []),
  ];
  const byProduct = new Map<string, PurchasesPackage>();
  for (const p of packages) byProduct.set(p.product.identifier.split(':')[0] ?? '', p);
  // Launch offer: displayed only when the store says this user is eligible (iOS); Google Play
  // only returns the offers a user can take
  const annual = byProduct.get('de_premium_annual');
  let introEligible = Platform.OS !== 'ios';
  if (annual?.product.introPrice && Platform.OS === 'ios') {
    const eligibility = await Purchases.checkTrialOrIntroductoryPriceEligibility([
      annual.product.identifier,
    ]);
    introEligible =
      eligibility[annual.product.identifier]?.status ===
      INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE;
  }
  const prices: StorePrice[] = [];
  for (const [productId, p] of byProduct) {
    const kind = planOfProduct(productId);
    if (!kind) continue;
    const intro = introEligible ? p.product.introPrice : null;
    prices.push({
      ...kind,
      productId,
      amount: p.product.price,
      currency: p.product.currencyCode,
      priceString: p.product.priceString,
      introAmount: intro?.price,
      introPriceString: intro?.priceString,
    });
  }
  return { prices, packages: byProduct };
}

// Asks the server to read the store state (after a purchase, a restore, or an old cache)
export async function syncSubscription(): Promise<void> {
  const { error } = await supabase.functions.invoke('sync-subscription', { body: {} });
  if (error) throw error;
}

export async function buyPackage(p: PurchasesPackage): Promise<'done' | 'cancelled'> {
  try {
    await Purchases.purchasePackage(p);
  } catch (error) {
    if ((error as { code?: string }).code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
      return 'cancelled';
    }
    throw error;
  }
  await syncSubscription();
  return 'done';
}

export async function restoreStorePurchases(): Promise<void> {
  await Purchases.restorePurchases();
  await syncSubscription();
}
