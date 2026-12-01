// End of the 14-day trial (pure): the banner from day 10, and local reminders on days 10, 12, 14
// (last day), 15 (limited access) and 21 (one gentle reminder, nothing after). No countdown is
// invented: everything comes from trial_ends_at.
export const TRIAL_DAYS = 14;
const DAY = 86_400_000;

export type TrialReminderKind = 'd10' | 'd12' | 'd14' | 'd15' | 'd21';
// Day of the trial (1 = the day it started) on which each reminder is sent
const DAYS: Record<TrialReminderKind, number> = { d10: 10, d12: 12, d14: 14, d15: 15, d21: 21 };

export type TrialState = {
  status: string;
  trial_ends_at: string | null;
  beta_until: string | null;
  // A paid or granted right (store subscription, Founders, admin)
  provider: string | null;
};

// Only a real 14-day trial (not a beta tester, nothing bought)
export function isRunningTrial(s: TrialState): boolean {
  return s.status === 'trialing' && s.trial_ends_at !== null && s.beta_until === null;
}

export function trialDaysLeft(trialEndsAt: string, now: Date): number {
  const ms = new Date(trialEndsAt).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / DAY);
}

// Banner from day 10 of the trial (5 days left or fewer)
export function showTrialBanner(s: TrialState, now: Date): boolean {
  if (!isRunningTrial(s) || !s.trial_ends_at) return false;
  const left = trialDaysLeft(s.trial_ends_at, now);
  return left > 0 && left <= TRIAL_DAYS - 9;
}

// Reminders still to come, at a given local hour of the day (instants in ms)
export function trialReminders(
  s: TrialState,
  now: Date,
  at: { hour: number; minute: number },
): { kind: TrialReminderKind; date: Date }[] {
  if (!isRunningTrial(s) || !s.trial_ends_at) return [];
  const start = new Date(new Date(s.trial_ends_at).getTime() - TRIAL_DAYS * DAY);
  return (Object.keys(DAYS) as TrialReminderKind[])
    .map((kind) => {
      const date = new Date(start.getTime() + (DAYS[kind] - 1) * DAY);
      date.setHours(at.hour, at.minute, 0, 0);
      return { kind, date };
    })
    .filter((r) => r.date.getTime() > now.getTime());
}
