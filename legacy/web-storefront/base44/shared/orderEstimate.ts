export type AuthoritativeLine = {
  quantity: number;
  unitAmount: string;
  currency: string;
};

export function variantGid(id: string): string {
  const value = String(id || "").trim();
  if (!value) return "";
  return value.startsWith("gid://") ? value : `gid://shopify/ProductVariant/${value}`;
}

/**
 * Subtotal from Shopify variant prices only.
 * Client price and priceAmount are ignored. Tax and shipping are not invented.
 */
export function subtotalFromAuthoritativePrices(lines: AuthoritativeLine[]) {
  if (!lines.length) return { ok: false as const, error: "No priced variants were returned." };
  const currency = lines[0].currency;
  let cents = 0;
  for (const line of lines) {
    if (!line.currency || line.currency !== currency) {
      return { ok: false as const, error: "Shopify returned mixed currencies." };
    }
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) {
      return { ok: false as const, error: "Invalid quantity." };
    }
    if (!/^\d+(\.\d{1,2})?$/.test(line.unitAmount)) {
      return { ok: false as const, error: "Shopify returned an unreadable price." };
    }
    cents += Math.round(Number(line.unitAmount) * 100) * line.quantity;
  }
  return {
    ok: true as const,
    subtotal: (cents / 100).toFixed(2),
    currency,
    estimatedTax: null,
    estimatedShipping: null,
    taxAndShipping: "calculated_by_shopify" as const,
  };
}

/** Stored abandoned-cart rows keep identity fields only. Money comes from Shopify. */
export function sanitizeAbandonedLines(items: Array<Record<string, unknown>> | null | undefined) {
  return (items || []).map((item) => ({
    variantId: variantGid(String(item.variantId || "")),
    quantity: Number(item.quantity) || 0,
    title: typeof item.title === "string" ? item.title.slice(0, 200) : "",
    size: typeof item.size === "string" ? item.size.slice(0, 40) : "",
    color: typeof item.color === "string" ? item.color.slice(0, 40) : "",
  })).filter((item) => item.variantId && item.quantity > 0);
}

/**
 * Abandoned-cart capture always stores the Shopify subtotal.
 * A sale price, a currency symbol, or a one-cent rounding gap is not a reason
 * to drop the row. Larger differences are flagged and the row is still saved.
 */
export function clientCartTotalDecision(serverSubtotal: string, clientTotal: unknown) {
  const serverCents = Math.round(Number(serverSubtotal) * 100);
  const stored = { ok: true as const, cart_total: serverSubtotal, mismatch: false };
  if (clientTotal === undefined || clientTotal === null || clientTotal === "") return stored;
  const numeric = typeof clientTotal === "number"
    ? clientTotal
    : Number(String(clientTotal).replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(numeric)) return { ...stored, mismatch: true };
  const clientCents = Math.round(numeric * 100);
  return { ...stored, mismatch: Math.abs(clientCents - serverCents) > 1 };
}
