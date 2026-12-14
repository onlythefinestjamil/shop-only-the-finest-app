import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { functionSchemas, parseFunctionInput, safeSearchTags } from "../base44/shared/functionInputs.ts";

const root = "base44/functions";
const entries = readdirSync(root)
  .map((name) => path.join(root, name, "entry.ts"))
  .filter((file) => statSync(file).isFile());

const signatureAuth = new Set([
  "shopifyOrderWebhook",
  "shopifyProductWebhook",
  "stripeWebhook",
  "recordAffiliateOrder",
]);

const publicFns = new Set([
  "barcodeLookup",
  "usdaFoodDetails",
  "usdaFoodSearch",
  "recordVisit",
  "trackAffiliateClick",
  "submitAffiliateApplication",
  "getSizingRecommendation",
  "estimateOrderCost",
  "createCheckout",
  "getShopifyProducts",
  "getShopifyProductByHandle",
  "getShopifyCollections",
  "getShopifyCollectionByHandle",
  "getRelatedProducts",
  "verifyCheckoutReturn",
]);

describe("function audit", () => {
  it("checks the method and does not trust a client role or price", () => {
    expect(entries.length).toBeGreaterThan(30);
    for (const file of entries) {
      const name = path.basename(path.dirname(file));
      const source = readFileSync(file, "utf8");
      expect(source, name).toContain("req.method");
      expect(source, name).not.toMatch(/body\.role/);
      expect(source, name).not.toMatch(/order_amount\s*\*/);
      if (source.includes("fetch(")) {
        expect(source, name).toContain("AbortSignal.timeout");
      }
      const signed = /requireSignedIn|requireAdmin|requireAdminOrAutomation|isAuthenticated|isAdminUser|auth\.me\(|verifyShopifyWebhook|verifyStripeWebhook/.test(source);
      expect(signed || publicFns.has(name) || signatureAuth.has(name), name).toBe(true);
    }
  });

  it("validates client input with zod and drops a submitted role or price", () => {
    for (const name of Object.keys(functionSchemas)) {
      const rejected = parseFunctionInput(name, { role: "admin", price: 1, order_amount: 1 });
      if (rejected.ok) {
        expect(rejected.data.role, name).toBeUndefined();
        expect(rejected.data.order_amount, name).toBeUndefined();
      }
    }
    expect(parseFunctionInput("barcodeLookup", { barcode: "../admin" }).ok).toBe(false);
    expect(parseFunctionInput("barcodeLookup", { barcode: "012345678905" }).ok).toBe(true);
    expect(parseFunctionInput("usdaFoodDetails", { id: "12;drop" }).ok).toBe(false);
    expect(parseFunctionInput("estimateOrderCost", {
      lineItems: [{ variantId: "1001", quantity: 1, price: "1.00" }],
    }).data.lineItems[0].price).toBeUndefined();
    expect(parseFunctionInput("deleteAccount", { confirm: "delete" }).ok).toBe(false);
    expect(parseFunctionInput("trackAffiliateClick", { ref_code: "Member Name" }).ok).toBe(false);
    expect(parseFunctionInput("getShopifySalesAnalytics", { days: 100000 }).ok).toBe(false);
    expect(parseFunctionInput("estimateOrderCost", {
      lineItems: [{ variantId: "1001", quantity: 99 }],
    }).ok).toBe(true);
    expect(parseFunctionInput("estimateOrderCost", {
      lineItems: [{ variantId: "1001", quantity: 100 }],
    }).ok).toBe(false);
    expect(safeSearchTags(['New Drop', 'tag:"admin"'])).toEqual(["New Drop"]);
  });
});
