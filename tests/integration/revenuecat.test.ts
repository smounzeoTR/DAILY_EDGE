// RevenueCat webhook and sync-subscription against the local stack. A mock of the REST API v2
// listens on port 54399 (config.toml: REVENUECAT_API_BASE = host.docker.internal:54399): the
// functions never trust the event, they read the customer state from this mock.
import { createServer, type Server } from 'node:http';
import { execSync } from 'node:child_process';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { assertMockProviders } from './guard.ts';

assertMockProviders();

type Status = { API_URL: string; PUBLISHABLE_KEY: string; SERVICE_ROLE_KEY: string };
const status = JSON.parse(execSync('supabase status -o json', { encoding: 'utf8' })) as Status;
const url = status.API_URL;
const admin = createClient(url, status.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PASSWORD = 'integration-test-password';
// Local-only values from supabase/config.toml ([edge_runtime.secrets])
const WEBHOOK_AUTH = 'local-dev-revenuecat-webhook';
const created: string[] = [];

// ---- Mock RevenueCat REST API v2 --------------------------------------------------------
type Customer = { subscriptions: unknown[]; purchases: unknown[] };
const customers = new Map<string, Customer>();
const PRODUCTS = [
  { id: 'prod_std_a', store_identifier: 'de_standard_annual' },
  { id: 'prod_prem_m', store_identifier: 'de_premium_monthly' },
  { id: 'prod_life', store_identifier: 'de_premium_lifetime' },
];
let server: Server;
let lastAuth = '';

beforeAll(async () => {
  server = createServer((req, res) => {
    lastAuth = req.headers.authorization ?? '';
    const path = (req.url ?? '').split('?')[0] ?? '';
    const send = (code: number, body: unknown) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    const m =
      /^\/v2\/projects\/local-project\/(products|customers\/([^/]+)(\/(subscriptions|purchases))?)$/.exec(
        path,
      );
    if (!m) return send(404, { type: 'not_found' });
    if (m[1] === 'products') return send(200, { object: 'list', items: PRODUCTS, next_page: null });
    const customer = customers.get(decodeURIComponent(m[2] ?? ''));
    if (!customer) return send(404, { type: 'resource_missing' });
    if (!m[4]) return send(200, { object: 'customer', id: m[2] });
    return send(200, {
      object: 'list',
      items: m[4] === 'subscriptions' ? customer.subscriptions : customer.purchases,
      next_page: null,
    });
  });
  await new Promise<void>((resolve) => server.listen(54399, '0.0.0.0', resolve));
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

async function onboardedUser(
  label: string,
): Promise<{ id: string; token: string; client: SupabaseClient }> {
  const email = `${label}-${Date.now()}-${Math.round(Math.random() * 1e6)}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { timezone: 'Europe/Paris' },
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');
  created.push(data.user.id);
  const client = createClient(url, status.PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { data: session } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  await client.rpc('confirm_adult_age');
  const { error: onboardError } = await client.rpc('complete_onboarding', {
    p_goal_title: 'Objectif',
    p_program_id: 'PR1',
    p_habits: [{ template_id: 'H02' }, { template_id: 'H03' }, { template_id: 'H04' }],
  });
  if (onboardError) throw onboardError;
  return { id: data.user.id, token: session.session?.access_token ?? '', client };
}

const webhook = (body: unknown, auth = WEBHOOK_AUTH) =>
  fetch(`${url}/functions/v1/revenuecat-webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: auth },
    body: JSON.stringify(body),
  });

async function subscriptionOf(userId: string) {
  const { data } = await admin
    .from('subscriptions')
    .select('plan, status, provider, store_product_id, current_period_end')
    .eq('user_id', userId)
    .single();
  return data;
}

async function waitFor<T>(read: () => Promise<T>, done: (v: T) => boolean): Promise<T> {
  for (let i = 0; i < 40; i += 1) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((r) => setTimeout(r, 250));
  }
  return read();
}

const END = Date.now() + 365 * 86_400_000;

describe('revenuecat-webhook', () => {
  it('refuses a wrong Authorization header', async () => {
    const res = await webhook({ event: { id: 'evt-bad', type: 'TEST' } }, 'wrong');
    expect(res.status).toBe(401);
  });

  it('reads the state from the API, never from the event; idempotent by event id', async () => {
    const user = await onboardedUser('rc-webhook');
    customers.set(user.id, {
      subscriptions: [
        {
          product_id: 'prod_std_a',
          status: 'active',
          gives_access: true,
          auto_renewal_status: 'will_renew',
          current_period_ends_at: END,
        },
      ],
      purchases: [],
    });
    const eventId = `evt-${user.id}`;
    // The event claims Premium: ignored, the API says Standard annual
    const event = {
      event: {
        id: eventId,
        type: 'INITIAL_PURCHASE',
        app_user_id: user.id,
        product_id: 'de_premium_monthly',
        environment: 'SANDBOX',
      },
    };
    // 200 at once; the sync runs after the answer
    expect((await webhook(event)).status).toBe(200);
    const sub = await waitFor(
      () => subscriptionOf(user.id),
      (s) => s?.provider === 'revenuecat',
    );
    expect(lastAuth).toBe('Bearer local-dev-revenuecat-key');
    expect(sub).toMatchObject({
      plan: 'standard',
      status: 'active',
      provider: 'revenuecat',
      store_product_id: 'de_standard_annual',
    });

    // A retry of the same event is recorded once
    const again = await webhook(event);
    expect(((await again.json()) as { status: string }).status).toBe('duplicate');
    const { data: rows } = await admin
      .from('revenuecat_events')
      .select('id, processed_at')
      .eq('id', eventId);
    expect(rows).toHaveLength(1);
    expect(rows?.[0]?.processed_at).not.toBeNull();

    // EXPIRATION: the store right ends, nothing else is deleted
    customers.set(user.id, { subscriptions: [], purchases: [] });
    await webhook({ event: { id: `${eventId}-exp`, type: 'EXPIRATION', app_user_id: user.id } });
    const expired = await waitFor(
      () => subscriptionOf(user.id),
      (s) => s?.status === 'expired',
    );
    expect(expired?.status).toBe('expired');
  });

  it('TEST events are answered without any sync', async () => {
    const res = await webhook({
      event: { id: `evt-test-${Date.now()}`, type: 'TEST', app_user_id: 'x' },
    });
    expect(res.status).toBe(200);
  });
});

describe('sync-subscription', () => {
  it('after a purchase: Founders lifetime from the API, premium without end', async () => {
    const user = await onboardedUser('rc-sync');
    customers.set(user.id, {
      subscriptions: [],
      purchases: [{ product_id: 'prod_life', status: 'owned' }],
    });
    const res = await fetch(`${url}/functions/v1/sync-subscription`, {
      method: 'POST',
      headers: { apikey: status.PUBLISHABLE_KEY, Authorization: `Bearer ${user.token}` },
    });
    expect(res.status).toBe(200);
    expect(((await res.json()) as { entitlement: string }).entitlement).toBe('premium');
    expect(await subscriptionOf(user.id)).toMatchObject({
      plan: 'premium',
      status: 'active',
      store_product_id: 'de_premium_lifetime',
      current_period_end: null,
    });
  });

  it('no store purchase: the trial is left untouched', async () => {
    const user = await onboardedUser('rc-trial');
    const res = await fetch(`${url}/functions/v1/sync-subscription`, {
      method: 'POST',
      headers: { apikey: status.PUBLISHABLE_KEY, Authorization: `Bearer ${user.token}` },
    });
    expect(res.status).toBe(200);
    expect(await subscriptionOf(user.id)).toMatchObject({ status: 'trialing', plan: 'premium' });
  });
});
