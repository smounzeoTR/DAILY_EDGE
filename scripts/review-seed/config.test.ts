import { describe, expect, it } from 'vitest';

import { checkReviewValues, pickServiceKey } from './config.ts';

describe('checkReviewValues', () => {
  it('needs a real address and a long password', () => {
    expect(
      checkReviewValues({
        REVIEW_ACCOUNT_EMAIL: 'review@dailyedge.fr',
        REVIEW_ACCOUNT_PASSWORD: 'x'.repeat(16),
      }),
    ).toEqual([]);
    expect(checkReviewValues({})).toHaveLength(2);
    expect(
      checkReviewValues({
        REVIEW_ACCOUNT_EMAIL: 'demo@daily-edge.local',
        REVIEW_ACCOUNT_PASSWORD: 'short',
      }),
    ).toHaveLength(2);
  });
});

describe('pickServiceKey', () => {
  it('prefers the new secret key, falls back on the legacy service_role key', () => {
    expect(
      pickServiceKey([
        { name: 'anon', type: 'legacy', api_key: 'a' },
        { name: 'service_role', type: 'legacy', api_key: 'b' },
        { name: 'default', type: 'secret', api_key: 'c' },
      ]),
    ).toBe('c');
    expect(pickServiceKey([{ name: 'service_role', type: 'legacy', api_key: 'b' }])).toBe('b');
    expect(pickServiceKey([{ name: 'anon', type: 'legacy', api_key: 'a' }])).toBeNull();
  });
});
