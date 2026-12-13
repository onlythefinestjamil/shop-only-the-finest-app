import { z } from 'zod';
import { createSocialAttemptGate, type AuthSessionResult } from './authToken';
import { decideNavigation } from './webViewPolicy';

/** A remote payload did not match the shape the app can use. */
export class ExternalResponseError extends Error {
  readonly source: 'catalog' | 'checkout' | 'auth';

  constructor(source: 'catalog' | 'checkout' | 'auth', message: string) {
    super(message);
    this.name = 'ExternalResponseError';
    this.source = source;
  }
}

const catalogEnvelope = z.object({
  products: z.array(z.unknown()),
}).passthrough();

const catalogProduct = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  handle: z.string().optional(),
  title: z.string().optional(),
}).passthrough();

const checkoutEnvelope = z.object({
  checkoutUrl: z.string().optional(),
  url: z.string().optional(),
}).passthrough();

export function parseCatalogProducts(payload: unknown): Record<string, unknown>[] {
  const envelope = catalogEnvelope.safeParse(payload);
  if (!envelope.success) {
    throw new ExternalResponseError('catalog', 'The catalog response was not usable.');
  }
  return envelope.data.products.flatMap((item) => {
    const product = catalogProduct.safeParse(item);
    return product.success ? [product.data as Record<string, unknown>] : [];
  });
}

export function parseCheckoutUrl(payload: unknown): string | null {
  const envelope = checkoutEnvelope.safeParse(payload);
  if (!envelope.success) {
    throw new ExternalResponseError('checkout', 'Checkout response was not usable.');
  }
  const url = envelope.data.checkoutUrl ?? envelope.data.url;
  if (!url || decideNavigation(url, { surface: 'checkout', isTopFrame: true }) !== 'allow') return null;
  return url;
}

type AuthAttempt = ReturnType<typeof createSocialAttemptGate>;

/**
 * A raw URL, including a deep link, is not a session. The token is taken
 * only from an openAuthSessionAsync result whose one-time state is still live.
 */
export function parseAuthCallback(result: AuthSessionResult | string, attempt: AuthAttempt, now: number): string {
  if (typeof result === 'string') {
    throw new ExternalResponseError('auth', 'Sign-in did not return a session.');
  }
  const token = attempt.accept(result, now);
  if (!token) throw new ExternalResponseError('auth', 'Sign-in did not return a session.');
  return token;
}
