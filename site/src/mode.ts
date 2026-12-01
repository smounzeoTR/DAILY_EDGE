// Site mode at build time (pure, tested in tests/site/mode.test.ts):
// - SITE_MODE_OVERRIDE ("waitlist" | "launch") wins (manual switch, one-click rollback);
// - otherwise "launch" from SITE_LAUNCH_AT (ISO date with offset), "waitlist" before.
export type SiteMode = 'waitlist' | 'launch';

export const DEFAULT_LAUNCH_AT = '2027-01-04T00:00:00+01:00';

export function resolveSiteMode(input: {
  override?: string | undefined;
  launchAt?: string | undefined;
  now?: Date;
}): SiteMode {
  if (input.override === 'waitlist' || input.override === 'launch') return input.override;
  const launchAt = new Date(input.launchAt || DEFAULT_LAUNCH_AT);
  if (Number.isNaN(launchAt.getTime()))
    throw new Error(`invalid SITE_LAUNCH_AT: ${input.launchAt}`);
  return (input.now ?? new Date()).getTime() >= launchAt.getTime() ? 'launch' : 'waitlist';
}

// "Janvier 1 %" box: launch mode only, until the end of the offer (decided at build time; the
// site workflow rebuilds daily, docs/exploitation.md)
export function januaryOfferShown(mode: SiteMode, until: string, now: Date = new Date()): boolean {
  return mode === 'launch' && now.getTime() < new Date(until).getTime();
}
