import { z } from 'zod';
import { readAccessToken } from './authToken';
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

const AUTH_HOSTS = new Set(['shoponlythefinest.com', 'www.shoponlythefinest.com']);
const TOKEN_PATTERN = /^[A-Za-z0-9\-._~+/]+=*$/;

export function parseAuthCallback(callbackUrl: string): string {
  let url: URL;
  try {
    url = new URL(callbackUrl);
  } catch {
    throw new ExternalResponseError('auth', 'Sign-in did not return a session.');
  }
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (url.protocol !== 'https:' || url.username || url.password || !AUTH_HOSTS.has(url.hostname) || path !== '/auth') {
    throw new ExternalResponseError('auth', 'Sign-in did not return a session.');
  }
  const token = readAccessToken(callbackUrl);
  if (!token || token.length < 20 || token.length > 4096 || !TOKEN_PATTERN.test(token)) {
    throw new ExternalResponseError('auth', 'Sign-in did not return a session.');
  }
  return token;
}
