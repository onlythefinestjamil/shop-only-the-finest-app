import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { subtotalFromAuthoritativePrices, variantGid } from "../base44/shared/orderEstimate.ts";
import { trackingDecision } from "../base44/shared/orderTracking.ts";

describe("order tracking", () => {
  it("requires the signed-in email and never returns an address", () => {
    expect(trackingDecision(null, "a@example.com").status).toBe(401);
    expect(trackingDecision({ email: "a@example.com" }, "other@example.com").status).toBe(403);
    const ok = trackingDecision({ email: "A@Example.com" }, "a@example.com");
    expect(ok.status).toBe(200);
    expect(ok.body.available).toBe(false);
    expect(ok.body.shippingAddress).toBeUndefined();
  });

  it("does not query the unsupported Storefront field", () => {
    const source = readFileSync("base44/functions/getOrderTracking/entry.ts", "utf8");
    expect(source).not.toContain("orderByNumber");
    expect(source).not.toContain("shippingAddress");
    expect(source).toContain("trackingDecision");
  });
});

describe("checkout estimate", () => {
  it("sums Shopify unit prices and does not invent tax or shipping", () => {
    const estimate = subtotalFromAuthoritativePrices([
      { quantity: 2, unitAmount: "10.00", currency: "USD" },
      { quantity: 1, unitAmount: "4.50", currency: "USD" },
    ]);
    expect(estimate).toMatchObject({
      ok: true,
      subtotal: "24.50",
      estimatedTax: null,
      estimatedShipping: null,
      taxAndShipping: "calculated_by_shopify",
    });
  });

  it("rejects client-shaped prices and bad quantities", () => {
    expect(variantGid("99")).toBe("gid://shopify/ProductVariant/99");
    expect(subtotalFromAuthoritativePrices([{ quantity: 0, unitAmount: "10.00", currency: "USD" }]).ok).toBe(false);
    expect(subtotalFromAuthoritativePrices([{ quantity: 1, unitAmount: "$10", currency: "USD" }]).ok).toBe(false);
  });

  it("does not read item.price or add a flat shipping fee", () => {
    const source = readFileSync("base44/functions/estimateOrderCost/entry.ts", "utf8");
    expect(source).not.toContain("item.price");
    expect(source).not.toContain("priceAmount");
    expect(source).not.toContain("0.08");
    expect(source).not.toContain("12.00");
    expect(source).toContain("subtotalFromAuthoritativePrices");
  });
});
