import { z } from 'zod';
import { readAccessToken } from './authToken';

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
  if (!url || !url.startsWith('http')) return null;
  return url;
}

export function parseAuthCallback(callbackUrl: string): string {
  const token = readAccessToken(callbackUrl);
  const parsed = z.string().min(1).safeParse(token);
  if (!parsed.success) {
    throw new ExternalResponseError('auth', 'Sign-in did not return a session.');
  }
  return parsed.data;
}
