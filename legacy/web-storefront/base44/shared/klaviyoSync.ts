import { isSafeEmail } from "./webhookSecurity.ts";

export const KLAVIYO_TIMEOUT_MS = 10_000;

export type SubscriberRow = {
  email?: unknown;
  name?: unknown;
  tier?: unknown;
};

/** Invalid addresses are not sent to Klaviyo. */
export function selectableSubscribers(subscribers: SubscriberRow[] | null | undefined) {
  const ready: SubscriberRow[] = [];
  let skipped = 0;
  for (const subscriber of subscribers || []) {
    if (!isSafeEmail(subscriber?.email)) {
      skipped += 1;
      continue;
    }
    ready.push(subscriber);
  }
  return { ready, skipped };
}
