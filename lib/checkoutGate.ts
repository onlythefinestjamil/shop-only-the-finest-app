import { sanitizeDiscountCode } from './discount';

export type CheckoutBlock = 'offline' | 'stock' | 'discount' | 'variant';

/** Why checkout must stop. Null means the Shopify handoff may start. */
export function checkoutBlock(input: {
  live: boolean;
  unavailableCount: number;
  discountDraft: string;
  lineCount: number;
  linesWithVariant: number;
}): CheckoutBlock | null {
  if (!input.live) return 'offline';
  if (input.unavailableCount > 0) return 'stock';
  if (input.discountDraft.trim() && !sanitizeDiscountCode(input.discountDraft)) return 'discount';
  if (input.linesWithVariant !== input.lineCount) return 'variant';
  return null;
}
