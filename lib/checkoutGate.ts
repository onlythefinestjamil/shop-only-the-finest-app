import { sanitizeDiscountCode } from './discount';

export type CheckoutBlock = 'offline' | 'stock' | 'discount' | 'variant' | 'price';

/** Why checkout must stop. Null means the Shopify handoff may start. */
export function checkoutBlock(input: {
  live: boolean;
  unavailableCount: number;
  discountDraft: string;
  lineCount: number;
  linesWithVariant: number;
  unsellableCount: number;
}): CheckoutBlock | null {
  if (!input.live) return 'offline';
  if (input.unavailableCount > 0) return 'stock';
  if (input.unsellableCount > 0) return 'price';
  if (input.discountDraft.trim() && !sanitizeDiscountCode(input.discountDraft)) return 'discount';
  if (input.linesWithVariant !== input.lineCount) return 'variant';
  return null;
}

/** One checkout at a time. A second tap while the first is in flight does nothing. */
export function createSingleFlight(): { start: () => boolean; finish: () => void } {
  let active = false;
  return {
    start() {
      if (active) return false;
      active = true;
      return true;
    },
    finish() {
      active = false;
    },
  };
}
