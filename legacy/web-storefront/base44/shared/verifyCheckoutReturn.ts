import { fingerprintsMatch } from "./cartFingerprint.ts";
import { resolveShopifyDomain } from "./shopifyEnv.ts";

export type CheckoutVerifyRequest = {
  checkout_token?: string;
  order_reference?: string;
  email?: string;
  cart_fingerprint?: string;
};

export type ProviderOrder = {
  configured?: boolean;
  unavailable?: boolean;
  found?: boolean;
  expired?: boolean;
  status?: string;
  email?: string;
  order_reference?: string;
  display_order_number?: string | null;
  line_items?: { variant_id: string; quantity: number }[];
  currency?: string;
  total_amount?: number;
};

const PAID = new Set(["paid", "authorized"]);

/**
 * Decide a checkout return from an authoritative provider order.
 * A missing provider, a wrong email, and an unknown status all look like not_found.
 * The response never includes the customer email.
 */
export function verifyOrderReturn(request: CheckoutVerifyRequest, provider: ProviderOrder | null) {
  const checkoutToken = String(request.checkout_token || "").trim();
  const orderReference = String(request.order_reference || "").trim();
  if (!checkoutToken && !orderReference) return { verified: false, reason: "missing" };
  if (!provider || provider.configured === false) return { verified: false, reason: "not_configured" };
  if (provider.unavailable) return { verified: false, reason: "temporarily_unavailable" };
  if (!provider.found) return { verified: false, reason: "not_found" };
  if (provider.expired) return { verified: false, reason: "expired" };
  if (provider.status === "pending") return { verified: false, reason: "pending" };
  if (!provider.status || !PAID.has(provider.status)) return { verified: false, reason: "not_found" };
  if (provider.email && request.email && provider.email.toLowerCase() !== String(request.email).toLowerCase()) {
    return { verified: false, reason: "not_found" };
  }
  const lineItems = provider.line_items || [];
  if (!request.cart_fingerprint || !fingerprintsMatch(request.cart_fingerprint, lineItems)) {
    return { verified: false, reason: "mismatch" };
  }
  return {
    verified: true,
    status: provider.status,
    order_reference: provider.order_reference || orderReference,
    display_order_number: provider.display_order_number ?? null,
    line_items: lineItems,
    currency: provider.currency || "USD",
    total_amount: provider.total_amount ?? 0,
  };
}

/** Production hosts and a missing domain never reach Shopify. */
export function shopifyLookupAllowed(domainRaw: string | null | undefined, allowProduction: string | null | undefined) {
  return resolveShopifyDomain(domainRaw, allowProduction);
}
