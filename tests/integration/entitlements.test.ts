// Lot 11a against the local stack: the 14-day trial starts with the onboarding, an account without
// a right gets no plan (402) and is not a failure of the fallback batch.
import { execSync } from 'node:child_process';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it } from 'vitest';

import { assertMockProviders } from './guard.ts';

assertMockProviders();

type Status = { API_URL: string; PUBLISHABLE_KEY: string; SERVICE_ROLE_KEY: string };
const status = JSON.parse(execSync('supabase status -o json', { encoding: 'utf8' })) as Status;
const url = status.API_URL;
const admin = createClient(url, status.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PASSWORD = 'integration-test-password';
const BATCH_SECRET = 'local-dev-plans-batch-secret';
const created: string[] = [];

type User = { id: string; token: string; client: SupabaseClient };

async function onboardedUser(label: string): Promise<User> {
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

async function generatePlan(token: string) {
  const res = await fetch(`${url}/functions/v1/generate-plan`, {
    method: 'POST',
    headers: {
      apikey: status.PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

afterAll(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe('entitlements', () => {
  it('the onboarding starts a 14-day premium trial', async () => {
    const user = await onboardedUser('trial');
    const { data } = await user.client.rpc('my_subscription');
    const sub = data as { entitlement: string; status: string; trial_ends_at: string };
    expect(sub.entitlement).toBe('premium');
    expect(sub.status).toBe('trialing');
    const days = (new Date(sub.trial_ends_at).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(13.9);
    expect(days).toBeLessThanOrEqual(14);
    expect((await generatePlan(user.token)).status).toBe(200);
  });

  it('trial over without a subscription: no plan (402), not a batch failure', async () => {
    const user = await onboardedUser('blocked');
    const { error } = await user.client.rpc('dev_end_trial');
    if (error) throw error;
    const res = await generatePlan(user.token);
    expect(res.status).toBe(402);
    expect(res.body.error).toBe('subscription_required');
    const { data: plans } = await admin.from('daily_plans').select('id').eq('user_id', user.id);
    expect(plans).toHaveLength(0);

    // The batch at 02:30 local time: this account is counted apart, not as a failure
    const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
    const batch = await fetch(`${url}/functions/v1/generate-plans-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-batch-secret': BATCH_SECRET },
      body: JSON.stringify({ now: `${local}T02:30:00+01:00` }),
    });
    const summary = (await batch.json()) as { failed: number; no_subscription: number };
    expect(summary.no_subscription).toBeGreaterThanOrEqual(1);
    expect(summary.failed).toBe(0);
  });

  it('standard subscription: plans again', async () => {
    const user = await onboardedUser('standard');
    await user.client.rpc('dev_end_trial');
    const { error } = await user.client.rpc('dev_subscribe', {
      p_plan: 'standard',
      p_period: 'annual',
    });
    if (error) throw error;
    const { data } = await user.client.rpc('my_subscription');
    expect((data as { entitlement: string }).entitlement).toBe('standard');
    expect((await generatePlan(user.token)).status).toBe(200);
  });
});
