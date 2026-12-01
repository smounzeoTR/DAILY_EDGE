import { describe, expect, it } from 'vitest';

import { parseDsn } from './sentry.ts';

describe('Sentry DSN', () => {
  it('store endpoint and key from the DSN', () => {
    expect(parseDsn('https://abc123@o1.ingest.de.sentry.io/4507')).toEqual({
      url: 'https://o1.ingest.de.sentry.io/api/4507/store/',
      key: 'abc123',
    });
    expect(parseDsn('')).toBeNull();
  });
});
