// npm run seed:demo — LOCAL ONLY. Creates the demo user of the spec (§ 8): Entrepreneur, PR1,
// day 10 today, 11 days of realistic history (2 skips, one low-energy day followed by a short
// version), habits, check-ins, a goal and last week's review. Re-runnable (recreates the user).
// Sign in with demo@daily-edge.local: the 6-digit code is in Mailpit (http://127.0.0.1:54324).
import { execSync } from 'node:child_process';

import { createClient } from '@supabase/supabase-js';

import type { Database } from '../../supabase/functions/_shared/database.types.ts';
import { addDays } from '../../supabase/functions/_shared/habits/schedule.ts';
import { localClock } from '../../supabase/functions/_shared/review/generateReview.ts';
import { assertLocal } from './guard.ts';
import { HISTORY_DAYS, must, seedJourney, TIMEZONE } from './journey.ts';

export const DEMO_EMAIL = 'demo@daily-edge.local';
// Local admin (role admin; the TOTP factor is enrolled in the app, then required)
export const ADMIN_EMAIL = 'admin@daily-edge.local';
// Low mood five days in a row: the support card shows on Today (lot 10a)
export const SUPPORT_EMAIL = 'support@daily-edge.local';

type Status = { API_URL: string; SERVICE_ROLE_KEY: string };
const status = JSON.parse(execSync('supabase status -o json', { encoding: 'utf8' })) as Status;
assertLocal(status.API_URL);
const db = createClient<Database>(status.API_URL, status.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  // DEMO_NOW (ISO date-time, local tests only) simulates the seeding time, e.g. a Sunday evening
  const now = process.env.DEMO_NOW ? new Date(process.env.DEMO_NOW) : new Date();
  if (Number.isNaN(now.getTime())) throw new Error(`invalid DEMO_NOW: ${process.env.DEMO_NOW}`);
  const today = localClock(now, TIMEZONE).date;
  const start = addDays(today, -11);

  // Recreate the demo and admin users (the admin's TOTP factor goes with it)
  const listed = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listed.error) throw listed.error;
  for (const email of [DEMO_EMAIL, ADMIN_EMAIL, SUPPORT_EMAIL]) {
    const existing = listed.data.users.find((u) => u.email === email);
    if (existing) {
      const removed = await db.auth.admin.deleteUser(existing.id);
      if (removed.error) throw removed.error;
    }
  }
  const createdAdmin = await db.auth.admin.createUser({
    email: ADMIN_EMAIL,
    email_confirm: true,
    user_metadata: { locale: 'fr', timezone: TIMEZONE, display_name: 'Admin' },
  });
  if (createdAdmin.error || !createdAdmin.data.user) throw createdAdmin.error;
  must(
    await db
      .from('profiles')
      .update({
        role: 'admin',
        onboarded_at: new Date().toISOString(),
        persona: 'entrepreneur',
        program_id: 'PR1',
        program_start_date: today,
        program_day: 1,
        level: 'beginner',
        daily_minutes: 15,
      })
      .eq('user_id', createdAdmin.data.user.id)
      .select('user_id'),
    'admin profile',
  );
  const createdSupport = await db.auth.admin.createUser({
    email: SUPPORT_EMAIL,
    email_confirm: true,
    user_metadata: { locale: 'fr', timezone: TIMEZONE, display_name: 'Sam' },
  });
  if (createdSupport.error || !createdSupport.data.user) throw createdSupport.error;
  const supportId = createdSupport.data.user.id;
  must(
    await db
      .from('profiles')
      .update({
        onboarded_at: new Date().toISOString(),
        persona: 'entrepreneur',
        program_id: 'PR1',
        program_start_date: addDays(today, -5),
        program_day: 1,
        level: 'beginner',
        daily_minutes: 15,
        consent_checkin: true,
        consent_at: new Date().toISOString(),
      })
      .eq('user_id', supportId)
      .select('user_id'),
    'support profile',
  );
  must(
    await db
      .from('checkins')
      .insert(
        [-5, -4, -3, -2, -1].map((offset) => ({
          user_id: supportId,
          date: addDays(today, offset),
          energy: 2,
          mood: offset === -3 ? 1 : 2,
          minutes_tomorrow: 15,
        })),
      )
      .select('date'),
    'support checkins',
  );
  const createdUser = await db.auth.admin.createUser({
    email: DEMO_EMAIL,
    email_confirm: true,
    user_metadata: { locale: 'fr', timezone: TIMEZONE, display_name: 'Alex' },
  });
  if (createdUser.error) throw createdUser.error;
  const created = createdUser.data.user;
  if (!created) throw new Error('demo user not created');
  const userId = created.id;

  const reviews = await seedJourney(db, userId, now);
  // The app shows the most recent review; lot6-review-demo answers two of its proposals
  const shown = reviews[reviews.length - 1]!;
  if (shown.types.length < 2) {
    throw new Error(
      `demo review of ${shown.weekStart} has ${shown.types.length} proposal(s), 2 expected`,
    );
  }

  console.log(`✅ Demo user ${DEMO_EMAIL} (PR1, day 10 today, ${HISTORY_DAYS} days of history)`);
  for (const r of reviews) {
    console.log(
      `   Review of the week of ${r.weekStart}: ${r.status}, proposals: ${JSON.stringify(r.types)}`,
    );
  }
  console.log(`✅ Admin ${ADMIN_EMAIL} (role admin, two-factor setup on first access)`);
  console.log(`✅ ${SUPPORT_EMAIL} (low mood for 5 days: support card on Today)`);
  console.log('   Sign in with the 6-digit code from Mailpit: http://127.0.0.1:54324');
}

await main();
