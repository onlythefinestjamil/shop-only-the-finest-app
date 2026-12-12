/**
 * Optional crash hook. No DSN is committed.
 * Set EXPO_PUBLIC_CRASH_REPORTING_DSN to an https collector URL to POST a short report.
 * Anything else, including an empty value, is ignored.
 */

import { redactSensitive } from './redact';

export function reportCrash(error: unknown, context = 'app'): void {
  const dsn = process.env.EXPO_PUBLIC_CRASH_REPORTING_DSN?.trim() ?? '';
  if (!dsn.startsWith('https://')) return;
  const raw = error instanceof Error ? error.message : String(error);
  const message = redactSensitive(raw);
  fetch(dsn, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, context }),
  }).catch(() => {});
}
