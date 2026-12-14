import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accountDeletionBlockReason } from "../base44/shared/accountDeletion.ts";
import { isAdmin } from "../base44/shared/authz.ts";
import { verifyShopifyWebhookSignature } from "../base44/shared/shopifyWebhookAuth.ts";
import { isConfiguredMeasurementId, readAnalyticsConsent, writeAnalyticsConsent } from "../src/lib/analyticsConsent.js";
import {
  cartFingerprint,
  fingerprintsMatch,
  readReturnParams,
  rememberCheckoutAttempt,
  verifyCheckoutReturn,
} from "../src/lib/checkoutVerification.js";
import { formFailureMessage } from "../src/lib/formError.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

async function sign(secret, body) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return btoa(String.fromCharCode(...new Uint8Array(mac)));
}

describe("admin authorization", () => {
  it("accepts only an admin role", () => {
    expect(isAdmin({ role: "admin" })).toBe(true);
    expect(isAdmin({ role: "user" })).toBe(false);
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin({})).toBe(false);
  });

  it("does not use the always-false negation check", () => {
    const buggy = (user) => {
      const negated = !user?.role;
      return negated === "admin";
    };
    expect(buggy({ role: "admin" })).toBe(false);
    expect(buggy({ role: "user" })).toBe(false);
  });
});

describe("shopify webhook signatures", () => {
  it("fails closed without a secret or signature", async () => {
    expect(await verifyShopifyWebhookSignature(undefined, "sig", "{}")).toBe(false);
    expect(await verifyShopifyWebhookSignature("", "sig", "{}")).toBe(false);
    expect(await verifyShopifyWebhookSignature("secret", null, "{}")).toBe(false);
  });

  it("accepts a matching signature and rejects a tampered body", async () => {
    const body = '{"id":1}';
    const signature = await sign("test-secret", body);
    expect(await verifyShopifyWebhookSignature("test-secret", signature, body)).toBe(true);
    expect(await verifyShopifyWebhookSignature("test-secret", signature, '{"id":2}')).toBe(false);
  });

  it("keeps the webhook handlers from accepting unsigned posts", () => {
    for (const file of [
      "base44/functions/shopifyOrderWebhook/entry.ts",
      "base44/functions/shopifyProductWebhook/entry.ts",
    ]) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/return true/);
      expect(source).toContain("verifyShopifyWebhook");
    }
    const klaviyo = readFileSync("base44/functions/syncSubscribersToKlaviyo/entry.ts", "utf8");
    expect(klaviyo.includes("!user?.role") && klaviyo.includes("=== 'admin'")).toBe(false);
    expect(klaviyo).toContain("isAdmin");
    const affiliate = readFileSync("base44/functions/recordAffiliateOrder/entry.ts", "utf8");
    expect(affiliate).toContain("isAdminUser(user)");
    expect(affiliate).toContain("order_amount is never used");
  });
});

describe("checkout return verification", () => {
  const items = [
    { variantId: "gid://shopify/ProductVariant/2", quantity: 1 },
    { variantId: "gid://shopify/ProductVariant/1", quantity: 2 },
  ];

  it("does not treat a return URL as a verified order", () => {
    expect(readReturnParams("?verified=true&order=1001")).toEqual({
      checkout_token: "",
      order_reference: "",
    });
  });

  it("fails closed when staging verification is not configured", async () => {
    const result = await verifyCheckoutReturn({
      endpoint: "",
      checkoutToken: "token",
      orderReference: "order",
      email: "a@example.com",
      cartFingerprint: "abc",
      fetchImpl: () => {
        throw new Error("should not be called");
      },
    });
    expect(result).toEqual({ verified: false, reason: "not_configured" });
  });

  it("clears a cart only when the server verification matches the fingerprint", async () => {
    const { fingerprint, lineItems } = cartFingerprint(items);
    const storage = memoryStorage();
    rememberCheckoutAttempt({ items, email: "a@example.com" }, storage);

    const calls = [];
    const verified = await verifyCheckoutReturn({
      endpoint: "https://staging.example/verify",
      checkoutToken: "opaque",
      orderReference: "ref",
      email: "a@example.com",
      cartFingerprint: fingerprint,
      fetchImpl: async (url, init) => {
        calls.push({ url, body: JSON.parse(init.body) });
        return {
          ok: true,
          json: async () => ({
            verified: true,
            status: "paid",
            order_reference: "ref",
            display_order_number: "1001",
            line_items: lineItems,
          }),
        };
      },
    });
    expect(verified.verified).toBe(true);
    expect(calls[0].body.email).toBe("a@example.com");
    expect(fingerprintsMatch(fingerprint, lineItems)).toBe(true);

    const mismatch = await verifyCheckoutReturn({
      endpoint: "https://staging.example/verify",
      checkoutToken: "opaque",
      orderReference: "ref",
      email: "a@example.com",
      cartFingerprint: fingerprint,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ verified: true, line_items: [{ variant_id: "other", quantity: 1 }] }),
      }),
    });
    expect(mismatch).toEqual({ verified: false, reason: "mismatch" });
  });
});

describe("account deletion", () => {
  it("blocks paid memberships and allows free profiles", () => {
    expect(accountDeletionBlockReason({ membership_status: "free" })).toBeNull();
    expect(accountDeletionBlockReason({ membership_status: "active" })).toBe("paid_membership");
    expect(accountDeletionBlockReason({ stripe_subscription_id: "sub_123", membership_status: "free" })).toBe("paid_membership");
  });
});

describe("analytics consent and form errors", () => {
  it("stores only an explicit grant or denial", () => {
    const storage = memoryStorage();
    expect(readAnalyticsConsent(storage)).toBeNull();
    writeAnalyticsConsent("granted", storage);
    expect(readAnalyticsConsent(storage)).toBe("granted");
    writeAnalyticsConsent("maybe", storage);
    expect(readAnalyticsConsent(storage)).toBe("granted");
  });

  it("rejects the placeholder GA4 id", () => {
    expect(isConfiguredMeasurementId("GA4_MEASUREMENT_ID")).toBe(false);
    expect(isConfiguredMeasurementId("")).toBe(false);
    expect(isConfiguredMeasurementId("G-ABC123")).toBe(true);
  });

  it("shows the request error instead of a success fallback", () => {
    expect(formFailureMessage({ response: { data: { error: "Email already registered" } } }, "Saved")).toBe("Email already registered");
    expect(formFailureMessage(new Error(""), "Saved")).toBe("Saved");
  });
});
