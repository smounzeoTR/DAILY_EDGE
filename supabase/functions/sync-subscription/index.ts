// sync-subscription: called by the app after a purchase, a restore, and at start when its
// subscription cache is old. Same logic as the webhook: the state is read from RevenueCat.
import { env, json, serviceClient } from '../_shared/plans/generatePlan.ts';
import { reportError } from '../_shared/ops/sentry.ts';
import { revenueCatFromEnv, syncUser } from '../_shared/revenuecat/sync.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'unauthorized' });
  const db = serviceClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const { data: auth, error: authError } = await db.auth.getUser(token);
  if (authError || !auth.user) return json(401, { error: 'unauthorized' });

  const rc = revenueCatFromEnv();
  // Without RevenueCat (local demonstration): nothing to sync
  if (!rc) return json(200, { status: 'not_configured' });
  try {
    const { entitlement } = await syncUser(db, rc, auth.user.id);
    return json(200, { status: 'synced', entitlement });
  } catch (error) {
    await reportError(error, { where: 'sync-subscription' });
    return json(502, { error: 'store_unavailable' });
  }
});
