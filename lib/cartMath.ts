export type CartLineAmounts = {
  key: string;
  price: number;
  quantity: number;
};

export function variantCartKey(
  productId: string,
  variant: { id: string; selectedOptions: { name: string; value: string }[] },
): string {
  if (variant.id) return variant.id;
  return `${productId}-${variant.selectedOptions.map((option) => `${option.name}:${option.value}`).join('|')}`;
}

export function addCartLine<T extends CartLineAmounts>(lines: T[], line: T): T[] {
  const existing = lines.find((item) => item.key === line.key);
  if (!existing) return [...lines, line];
  return lines.map((item) => (item.key === line.key ? { ...item, quantity: item.quantity + line.quantity } : item));
}

export function setCartQuantity<T extends CartLineAmounts>(lines: T[], key: string, quantity: number): T[] {
  if (quantity <= 0) return lines.filter((item) => item.key !== key);
  return lines.map((item) => (item.key === key ? { ...item, quantity } : item));
}

export function removeCartLine<T extends { key: string }>(lines: T[], key: string): T[] {
  return lines.filter((item) => item.key !== key);
}

export function unavailableLineKeys(
  lines: { key: string; productId: string; variantId: string }[],
  products: { id: string; variants: { id: string; available: boolean }[] }[],
  live: boolean,
): string[] {
  return lines.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    if (!product) return live ? [line.key] : [];
    const variant = product.variants.find((item) => item.id === line.variantId);
    if (!variant || !variant.available) return [line.key];
    return [];
  });
}

export function cartCount(lines: { quantity: number }[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** One line in dollars, summed in cents. */
export function lineTotal(price: number, quantity: number): number {
  return (Math.round(price * 100) * quantity) / 100;
}

/** Subtotal in dollars, summed in cents so 19.99 × 2 stays 39.98. */
export function cartSubtotal(lines: { price: number; quantity: number }[]): number {
  const cents = lines.reduce((sum, line) => sum + Math.round(lineTotal(line.price, line.quantity) * 100), 0);
  return cents / 100;
}
