/**
 * Base44 SDK client for Only The Finest.
 *
 * The client is created on first use from the resolved runtime config.
 * A staging build with the placeholder app id does not construct a client.
 */

import { createClient, type Base44Client } from '@base44/sdk';
import { config, STAGING_APP_ID_PLACEHOLDER } from './config';

function createBase44Client(): Base44Client {
  return createClient({
    appId: config.appId,
    appBaseUrl: config.appBaseUrl,
    serverUrl: config.serverUrl,
    requiresAuth: false,
    analytics: { enabled: false },
  });
}

let client: Base44Client | null = null;

export function getBase44Client(): Base44Client {
  if (!config.configured) {
    throw new Error(
      `Staging Base44 app id is not set. Replace ${STAGING_APP_ID_PLACEHOLDER} for this build.`,
    );
  }
  if (!client) client = createBase44Client();
  return client;
}

/** Drop the in-memory client after logout so no token remains on the old instance. */
export function resetBase44Client(): Base44Client | null {
  client = null;
  if (!config.configured) return null;
  client = createBase44Client();
  return client;
}
