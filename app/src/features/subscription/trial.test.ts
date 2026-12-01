import { describe, expect, it } from 'vitest';

import { isRunningTrial, showTrialBanner, trialDaysLeft, trialReminders } from './trial';

// Trial started on 1 December 2026 at 10:00 (Paris), ends 14 days later
const trial = {
  status: 'trialing',
  trial_ends_at: '2026-12-15T09:00:00Z',
  beta_until: null,
  provider: null,
};
const at = { hour: 10, minute: 0 };

describe('end of the trial', () => {
  it('days left are computed from the end date', () => {
    expect(trialDaysLeft(trial.trial_ends_at, new Date('2026-12-10T09:00:00Z'))).toBe(5);
    expect(trialDaysLeft(trial.trial_ends_at, new Date('2026-12-16T09:00:00Z'))).toBe(0);
  });

  it('banner from day 10 only, never for beta testers or buyers', () => {
    expect(showTrialBanner(trial, new Date('2026-12-09T09:00:00Z'))).toBe(false);
    expect(showTrialBanner(trial, new Date('2026-12-10T09:30:00Z'))).toBe(true);
    expect(
      showTrialBanner(
        { ...trial, beta_until: '2027-01-31T22:59:59Z' },
        new Date('2026-12-12T09:00:00Z'),
      ),
    ).toBe(false);
    expect(showTrialBanner({ ...trial, status: 'active' }, new Date('2026-12-12T09:00:00Z'))).toBe(
      false,
    );
  });

  it('reminders on days 10, 12, 14, 15 and 21, nothing after', () => {
    const reminders = trialReminders(trial, new Date('2026-12-01T10:00:00Z'), at);
    expect(reminders.map((r) => r.kind)).toEqual(['d10', 'd12', 'd14', 'd15', 'd21']);
    const days = reminders.map((r) => r.date.getDate());
    expect(days[0]! - new Date('2026-12-01T10:00:00Z').getDate()).toBe(9);
    expect(days[4]! - days[0]!).toBe(11);
  });

  it('past reminders are not scheduled again; none once something was bought', () => {
    expect(trialReminders(trial, new Date('2026-12-13T12:00:00Z'), at).map((r) => r.kind)).toEqual([
      'd14',
      'd15',
      'd21',
    ]);
    expect(
      trialReminders({ ...trial, status: 'active' }, new Date('2026-12-01T10:00:00Z'), at),
    ).toEqual([]);
    expect(isRunningTrial({ ...trial, beta_until: '2027-01-31T22:59:59Z' })).toBe(false);
  });
});
