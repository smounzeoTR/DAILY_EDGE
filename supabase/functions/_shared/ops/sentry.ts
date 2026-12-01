import { denoEnv } from './env.ts';

// Minimal Sentry reporting for the Edge Functions (no SDK): one error event per call, without
// personal data (message and tags only). Off when SENTRY_DSN_FUNCTIONS is empty.
export function parseDsn(dsn: string): { url: string; key: string } | null {
  const m = /^https:\/\/([^@]+)@([^/]+)\/(\d+)$/.exec(dsn.trim());
  if (!m) return null;
  return { url: `https://${m[2]}/api/${m[3]}/store/`, key: m[1] ?? '' };
}

export async function reportError(
  error: unknown,
  tags: Record<string, string> = {},
): Promise<void> {
  console.error(tags.where ?? 'error', error);
  const dsn = parseDsn(denoEnv('SENTRY_DSN_FUNCTIONS') ?? '');
  if (!dsn) return;
  const message = error instanceof Error ? error.message : String(error);
  try {
    await fetch(dsn.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${dsn.key}, sentry_client=daily-edge-functions/1.0`,
      },
      body: JSON.stringify({
        message: message.slice(0, 300),
        level: 'error',
        platform: 'javascript',
        environment: denoEnv('OPS_ENV_NAME') ?? 'local',
        tags,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Reporting never breaks the function
  }
}
