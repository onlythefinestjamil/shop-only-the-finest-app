import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PRODUCTION_SHOP_DOMAIN,
  checkoutUrlAllowed,
  resolveShopifyDomain,
  storefrontConfig,
} from "../base44/shared/shopifyEnv.ts";

const API_FILES = [
  "base44/functions/getShopifyProducts/entry.ts",
  "base44/functions/getShopifyProductByHandle/entry.ts",
  "base44/functions/getShopifyCollections/entry.ts",
  "base44/functions/getShopifyCollectionByHandle/entry.ts",
  "base44/functions/getRelatedProducts/entry.ts",
  "base44/functions/createCheckout/entry.ts",
  "base44/functions/getShopifySalesAnalytics/entry.ts",
  "base44/shared/shopifyMembershipAdmin.ts",
];

describe("shopify environment", () => {
  it("refuses to call Shopify when the domain is unset", () => {
    expect(resolveShopifyDomain("", "true").ok).toBe(false);
    expect(resolveShopifyDomain(undefined, undefined).error).toMatch(/not set/);
  });

  it("blocks the production shop unless production is explicitly allowed", () => {
    const blocked = resolveShopifyDomain(PRODUCTION_SHOP_DOMAIN, "false");
    expect(blocked.ok).toBe(false);
    const allowed = resolveShopifyDomain(`https://${PRODUCTION_SHOP_DOMAIN}/`, "true");
    expect(allowed).toEqual({ ok: true, domain: PRODUCTION_SHOP_DOMAIN });
  });

  it("accepts a staging myshopify host and rejects other hosts", () => {
    expect(resolveShopifyDomain("otf-staging.myshopify.com", undefined)).toEqual({
      ok: true,
      domain: "otf-staging.myshopify.com",
    });
    expect(resolveShopifyDomain("evil.example.com", "true").ok).toBe(false);
  });

  it("allows checkout redirects only on the configured host", () => {
    const env = { SHOPIFY_STORE_DOMAIN: "otf-staging.myshopify.com", SHOPIFY_ALLOW_PRODUCTION: "" };
    expect(checkoutUrlAllowed("https://otf-staging.myshopify.com/cart/c/1", env)).toBe(true);
    expect(checkoutUrlAllowed(`https://${PRODUCTION_SHOP_DOMAIN}/cart/c/1`, env)).toBe(false);
    expect(checkoutUrlAllowed("http://otf-staging.myshopify.com/cart/c/1", env)).toBe(false);
    expect(checkoutUrlAllowed("https://otf-staging.myshopify.com/cart/c/1", {})).toBe(false);
  });

  it("requires a storefront token before building an API url", () => {
    const missing = storefrontConfig((name) => (name === "SHOPIFY_STORE_DOMAIN" ? "otf-staging.myshopify.com" : ""), "2024-10");
    expect(missing.ok).toBe(false);
    const ready = storefrontConfig((name) => {
      if (name === "SHOPIFY_STORE_DOMAIN") return "otf-staging.myshopify.com";
      if (name === "SHOPIFY_STOREFRONT_API_TOKEN") return "token";
      return "";
    }, "2024-10");
    expect(ready.url).toBe("https://otf-staging.myshopify.com/api/2024-10/graphql.json");
  });

  it("removes the hardcoded production host from Shopify API callers", () => {
    for (const file of API_FILES) {
      expect(readFileSync(file, "utf8")).not.toContain(PRODUCTION_SHOP_DOMAIN);
    }
  });
});
