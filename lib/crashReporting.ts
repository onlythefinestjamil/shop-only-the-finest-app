/**
 * Optional crash hook. No DSN is committed.
 * Set EXPO_PUBLIC_CRASH_REPORTING_DSN to an https collector URL to POST a short report.
 * Anything else, including an empty value, is ignored.
 */

export function reportCrash(error: unknown, context = 'app'): void {
  const dsn = process.env.EXPO_PUBLIC_CRASH_REPORTING_DSN?.trim() ?? '';
  if (!dsn.startsWith('https://')) return;
  const message = error instanceof Error ? error.message : String(error);
  fetch(dsn, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, context }),
  }).catch(() => {});
}
