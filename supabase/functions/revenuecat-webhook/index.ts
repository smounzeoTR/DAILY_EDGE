// revenuecat-webhook: RevenueCat purchase events. Checked by the Authorization header (constant
// time), recorded once per event id (retries and duplicates ignored), answered 200 quickly; the
// customer state is then read from the REST API (never from the event) and applied.
import { env, json, serviceClient } from '../_shared/plans/generatePlan.ts';
import { reportError } from '../_shared/ops/sentry.ts';
import { safeEqual } from '../_shared/ops/secret.ts';
import { usersOfEvent } from '../_shared/revenuecat/state.ts';
import { revenueCatFromEnv, syncUser } from '../_shared/revenuecat/sync.ts';

type RcEvent = {
  id?: unknown;
  type?: unknown;
  environment?: unknown;
  app_user_id?: string | null;
  original_app_user_id?: string | null;
  aliases?: string[] | null;
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
};

// Background work after the answer (Supabase Edge Runtime)
declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void } | undefined;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const expected = env('REVENUECAT_WEBHOOK_AUTH');
  const header = req.headers.get('Authorization') ?? '';
  // The dashboard value is sent as is; "Bearer <value>" accepted too
  const given = header.replace(/^Bearer\s+/i, '');
  if (!header || !(safeEqual(header, expected) || safeEqual(given, expected))) {
    return json(401, { error: 'unauthorized' });
  }

  let event: RcEvent;
  try {
    event = ((await req.json()) as { event?: RcEvent }).event ?? {};
  } catch {
    return json(400, { error: 'invalid_request' });
  }
  if (typeof event.id !== 'string' || typeof event.type !== 'string') {
    return json(400, { error: 'invalid_request' });
  }
  const eventId = event.id;
  const db = serviceClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const rc = revenueCatFromEnv();
  if (!rc) {
    // Not configured: RevenueCat retries later (the event is not recorded)
    await reportError(new Error('revenuecat not configured'), { where: 'revenuecat-webhook' });
    return json(503, { error: 'not_configured' });
  }
  const { data: isNew, error } = await db.rpc('record_revenuecat_event', {
    p_id: eventId,
    p_type: event.type,
    p_app_user_id: event.app_user_id ?? null,
    p_environment: typeof event.environment === 'string' ? event.environment : null,
  });
  if (error) {
    await reportError(error, { where: 'revenuecat-webhook', step: 'record' });
    return json(500, { error: 'internal_error' });
  }
  if (!isNew) return json(200, { status: 'duplicate' });

  const work = async () => {
    const failures: string[] = [];
    // TEST: nothing to sync (the dashboard checks the endpoint)
    const users = event.type === 'TEST' ? [] : usersOfEvent(event);
    for (const userId of users) {
      try {
        await syncUser(db, rc, userId);
      } catch (err) {
        // A RevenueCat id that is not (or no longer) a Daily Edge account
        if ((err as { message?: string }).message === 'user_not_found') continue;
        failures.push(userId);
        await reportError(err, { where: 'revenuecat-webhook', type: String(event.type) });
      }
    }
    if (failures.length > 0) {
      await db.from('ops_alerts').upsert(
        {
          kind: 'store_sync_failed',
          day: new Date().toISOString().slice(0, 10),
          detail: { event_type: event.type, users: failures.length },
        },
        { onConflict: 'kind,day', ignoreDuplicates: true },
      );
    }
    await db.rpc('finish_revenuecat_event', {
      p_id: eventId,
      p_error: failures.length > 0 ? `sync failed for ${failures.length} user(s)` : null,
    });
  };
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(work());
  else await work();
  return json(200, { status: 'received' });
});
