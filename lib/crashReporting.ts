/**
 * Crash reporting with no SDK key.
 * The default adapter records nothing. A future Sentry adapter can be
 * installed with setCrashAdapter. An optional https DSN posts a redacted
 * message only. Tokens are stripped before that post.
 */

import { redactSensitive } from './redact';

export type CrashContext = { source: string };

export type CrashAdapter = {
  captureException: (error: unknown, context: CrashContext) => void;
};

const noopAdapter: CrashAdapter = {
  captureException: () => {},
};

let adapter: CrashAdapter = noopAdapter;
let handlerInstalled = false;

export function setCrashAdapter(next: CrashAdapter | null): void {
  adapter = next ?? noopAdapter;
}

export function reportCrash(error: unknown, source = 'app'): void {
  adapter.captureException(error, { source });
  const dsn = process.env.EXPO_PUBLIC_CRASH_REPORTING_DSN?.trim() ?? '';
  if (!dsn.startsWith('https://')) return;
  const raw = error instanceof Error ? error.message : String(error);
  const message = redactSensitive(raw);
  fetch(dsn, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, source }),
  }).catch(() => {});
}

type GlobalErrorUtils = {
  getGlobalHandler: () => (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler: (handler: (error: unknown, isFatal?: boolean) => void) => void;
};

/** Forward uncaught JS errors to the no-op adapter. Safe when ErrorUtils is absent. */
export function installCrashHandler(): void {
  if (handlerInstalled) return;
  const utils = (globalThis as { ErrorUtils?: GlobalErrorUtils }).ErrorUtils;
  if (!utils) return;
  handlerInstalled = true;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((error, isFatal) => {
    reportCrash(error, isFatal ? 'fatal' : 'global');
    previous(error, isFatal);
  });
}
