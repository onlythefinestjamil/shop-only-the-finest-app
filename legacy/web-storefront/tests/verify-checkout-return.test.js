import { describe, expect, it } from "vitest";
import { cartFingerprint } from "../base44/shared/cartFingerprint.ts";
import { PRODUCTION_SHOP_DOMAIN } from "../base44/shared/shopifyEnv.ts";
import { shopifyLookupAllowed, verifyOrderReturn } from "../base44/shared/verifyCheckoutReturn.ts";
import {
  clearCheckoutAttempt,
  readCheckoutAttempt,
  rememberCheckoutAttempt,
  verifyCheckoutReturn,
} from "../src/lib/checkoutVerification.js";

const items = [{ variant_id: "gid://shopify/ProductVariant/5", quantity: 1 }];
const fingerprint = cartFingerprint(items).fingerprint;

const paid = {
  found: true,
  status: "paid",
  email: "buyer@example.com",
  order_reference: "1001",
  display_order_number: "#1001",
  line_items: items,
  currency: "USD",
  total_amount: 40,
};

describe("checkout return verification", () => {
  it("rejects a return with no provider token", () => {
    expect(verifyOrderReturn({}, paid)).toEqual({ verified: false, reason: "missing" });
  });

  it("confirms a paid order when the cart fingerprint matches", () => {
    const result = verifyOrderReturn({
      checkout_token: "opaque",
      email: "buyer@example.com",
      cart_fingerprint: fingerprint,
    }, paid);
    expect(result.verified).toBe(true);
    expect(result.line_items).toEqual(items);
    expect(result.email).toBeUndefined();
  });

  it("keeps pending, mismatch, expired, and unknown orders unverified", () => {
    const request = { checkout_token: "opaque", cart_fingerprint: fingerprint, email: "buyer@example.com" };
    expect(verifyOrderReturn(request, { ...paid, status: "pending" }).reason).toBe("pending");
    expect(verifyOrderReturn(request, { ...paid, expired: true }).reason).toBe("expired");
    expect(verifyOrderReturn({ ...request, cart_fingerprint: "nope" }, paid).reason).toBe("mismatch");
    expect(verifyOrderReturn(request, { ...paid, status: "refunded" }).reason).toBe("not_found");
    expect(verifyOrderReturn(request, { found: false }).reason).toBe("not_found");
    expect(verifyOrderReturn(request, { unavailable: true }).reason).toBe("temporarily_unavailable");
  });

  it("does not reveal that an order belongs to someone else", () => {
    const result = verifyOrderReturn({
      checkout_token: "opaque",
      email: "other@example.com",
      cart_fingerprint: fingerprint,
    }, paid);
    expect(result).toEqual({ verified: false, reason: "not_found" });
  });

  it("is idempotent for the same provider result", () => {
    const request = { order_reference: "1001", cart_fingerprint: fingerprint, email: "buyer@example.com" };
    expect(verifyOrderReturn(request, paid)).toEqual(verifyOrderReturn(request, paid));
  });

  it("remembers the cart and accepts a verified return for that cart", async () => {
    const memory = new Map();
    const storage = {
      setItem: (key, value) => memory.set(key, value),
      getItem: (key) => (memory.has(key) ? memory.get(key) : null),
      removeItem: (key) => memory.delete(key),
    };
    const saved = rememberCheckoutAttempt({
      items: [{ variantId: "gid://shopify/ProductVariant/5", quantity: 1 }],
      email: "buyer@example.com",
    }, storage);
    expect(readCheckoutAttempt(storage)).toEqual(saved);
    const result = await verifyCheckoutReturn({
      endpoint: "https://staging.example/verify",
      checkoutToken: "opaque",
      orderReference: "",
      email: "buyer@example.com",
      cartFingerprint: saved.fingerprint,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ verified: true, status: "paid", line_items: items, order_reference: "1001" }),
      }),
    });
    expect(result.verified).toBe(true);
    expect(result.order_reference).toBe("1001");
    clearCheckoutAttempt(storage);
    expect(readCheckoutAttempt(storage)).toBeNull();
  });

  it("keeps the cart when return verification is not configured", async () => {
    const result = await verifyCheckoutReturn({
      endpoint: "",
      checkoutToken: "opaque",
      orderReference: "",
      email: "buyer@example.com",
      cartFingerprint: fingerprint,
    });
    expect(result).toEqual({ verified: false, reason: "not_configured" });
  });

  it("refuses the production shop and an unset domain", () => {
    expect(shopifyLookupAllowed(undefined, undefined).ok).toBe(false);
    expect(shopifyLookupAllowed(PRODUCTION_SHOP_DOMAIN, undefined).ok).toBe(false);
    expect(shopifyLookupAllowed("otf-staging.myshopify.com", undefined).ok).toBe(true);
    expect(verifyOrderReturn({ checkout_token: "opaque" }, { configured: false }).reason).toBe("not_configured");
  });
});
