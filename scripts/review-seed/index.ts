// npm run review:seed -- --env recette|production [--confirm-production]
// (--env local: local stack, values from the shell environment, to check the script)
// Creates (or recreates) the App Store / Google Play reviewers' account: password sign-in for this
// address only, onboarded, 11 days of realistic history (same journey as seed:demo), Premium by
// review_access. Idempotent: every run recreates the account with fresh dates.
// Values in .env.<env>: REVIEW_ACCOUNT_EMAIL, REVIEW_ACCOUNT_PASSWORD (never printed).
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { createClient } from '@supabase/supabase-js';

import type { Database } from '../../supabase/functions/_shared/database.types.ts';
import { assertLocal } from '../seed-demo/guard.ts';
import { HISTORY_DAYS, must, seedJourney, TIMEZONE } from '../seed-demo/journey.ts';
import { checkReviewValues, pickServiceKey } from './config.ts';

const root = resolve(import.meta.dirname, '../..');
const { values } = parseArgs({
  options: {
    env: { type: 'string' },
    'confirm-production': { type: 'boolean', default: false },
  },
});

function fail(message: string): never {
  console.error(`❌ ${message}`);
  process.exit(1);
}

const target = values.env;
if (target !== 'local' && target !== 'recette' && target !== 'production')
  fail('--env doit valoir recette ou production (ou local)');
if (target === 'production' && !values['confirm-production'])
  fail('écriture en production : ajouter --confirm-production');
if (target !== 'local') {
  const envFile = resolve(root, `.env.${target}`);
  if (!existsSync(envFile)) fail(`.env.${target} absent (copier .env.deploy.example)`);
  process.loadEnvFile(envFile);
}
const env = process.env;
const errors = checkReviewValues(env);
if (errors.length > 0) fail(errors.join(' ; '));
const email = (env.REVIEW_ACCOUNT_EMAIL ?? '').trim().toLowerCase();
const password = env.REVIEW_ACCOUNT_PASSWORD ?? '';

async function projectAccess(): Promise<{ url: string; key: string }> {
  if (target === 'local') {
    const status = JSON.parse(execSync('supabase status -o json', { encoding: 'utf8' })) as {
      API_URL: string;
      SERVICE_ROLE_KEY: string;
    };
    assertLocal(status.API_URL);
    return { url: status.API_URL, key: status.SERVICE_ROLE_KEY };
  }
  for (const key of ['SUPABASE_PROJECT_REF', 'SUPABASE_URL', 'SUPABASE_ACCESS_TOKEN']) {
    if (!env[key]) fail(`${key} manquant dans .env.${target}`);
  }
  // Service key read from the Management API at run time (never stored, never printed)
  const response = await fetch(
    `https://api.supabase.com/v1/projects/${env.SUPABASE_PROJECT_REF}/api-keys?reveal=true`,
    { headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}` } },
  );
  if (!response.ok) fail(`clés du projet illisibles (HTTP ${response.status})`);
  const key = pickServiceKey((await response.json()) as { name?: string; type?: string }[]);
  if (!key) fail('aucune clé de service trouvée pour le projet');
  return { url: env.SUPABASE_URL ?? '', key };
}

const access = await projectAccess();
const db = createClient<Database>(access.url, access.key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// The migration of the reviewers' account must be deployed (deploy db)
const probe = await db.rpc('uses_password_sign_in', { p_email: email });
if (probe.error)
  fail(`migration review_account absente : lancer d'abord deploy db (${probe.error.message})`);

// Recreate the account (fresh history relative to today)
for (let page = 1; page <= 100; page += 1) {
  const listed = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (listed.error) throw listed.error;
  const existing = listed.data.users.find((u) => u.email?.toLowerCase() === email);
  if (existing) {
    const removed = await db.auth.admin.deleteUser(existing.id);
    if (removed.error) throw removed.error;
    break;
  }
  if (listed.data.users.length < 1000) break;
}
const created = await db.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { locale: 'en', timezone: TIMEZONE, display_name: 'Alex' },
});
if (created.error || !created.data.user) fail(`création du compte : ${created.error?.message}`);
const userId = created.data.user.id;

// Only this address signs in with a password
must(
  await db
    .from('app_settings')
    .upsert({ key: 'review_account_email', value: email, updated_at: new Date().toISOString() })
    .select('key'),
  'review_account_email',
);
must(
  await db
    .from('profiles')
    .update({ review_access: true, beta_tester: false })
    .eq('user_id', userId)
    .select('user_id'),
  'review_access',
);
const reviews = await seedJourney(db, userId, new Date());
// Adult age confirmed, as in the app (lot 10b)
must(
  await db
    .from('profiles')
    .update({ adult_confirmed_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select('user_id'),
  'adult confirmation',
);

const others = await db.rpc('password_accounts_besides_review');
console.log(
  `✅ Compte des vérificateurs prêt sur ${target} (${HISTORY_DAYS} jours d'historique, Premium)`,
);
console.log(`   Bilans : ${reviews.map((r) => `${r.weekStart} ${r.status}`).join(', ')}`);
if (others.error)
  console.log(`⚠️  contrôle des mots de passe impossible : ${others.error.message}`);
else if ((others.data ?? 0) > 0 && target === 'local')
  console.log(
    `   ${others.data} autre(s) compte(s) local(aux) avec mot de passe (tests d'intégration).`,
  );
else if ((others.data ?? 0) > 0)
  fail(`${others.data} autre(s) compte(s) avec un mot de passe : à vérifier dans Auth`);
else console.log('   Aucun autre compte n’a de mot de passe.');
