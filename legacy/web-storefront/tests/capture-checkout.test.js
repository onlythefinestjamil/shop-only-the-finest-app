import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clientCartTotalDecision, sanitizeAbandonedLines } from "../base44/shared/orderEstimate.ts";

describe("abandoned checkout totals", () => {
  it("stores the Shopify subtotal when the shopper's total differs", () => {
    expect(clientCartTotalDecision("24.50", undefined)).toEqual({
      ok: true,
      cart_total: "24.50",
      mismatch: false,
    });
    expect(clientCartTotalDecision("24.50", 24.5)).toMatchObject({ ok: true, mismatch: false });
    expect(clientCartTotalDecision("24.50", 24.51)).toMatchObject({ ok: true, mismatch: false, cart_total: "24.50" });
    expect(clientCartTotalDecision("24.50", "£19.36")).toEqual({
      ok: true,
      cart_total: "24.50",
      mismatch: true,
    });
    expect(clientCartTotalDecision("24.50", 19.99)).toMatchObject({
      ok: true,
      cart_total: "24.50",
      mismatch: true,
    });
  });

  it("drops client money fields from the stored lines", () => {
    const stored = sanitizeAbandonedLines([
      { variantId: "99", quantity: 2, title: "Tee", priceAmount: 1, cartTotal: 1, size: "M" },
    ]);
    expect(stored).toEqual([
      { variantId: "gid://shopify/ProductVariant/99", quantity: 2, title: "Tee", size: "M", color: "" },
    ]);
    expect(JSON.stringify(stored)).not.toMatch(/price|cartTotal/i);
  });

  it("sends the shopper cart sum and variant ids, not browser unit prices", () => {
    const checkout = readFileSync("src/pages/Checkout.jsx", "utf8");
    const start = checkout.indexOf('invoke("captureCheckoutSession"');
    const capture = checkout.slice(start, checkout.indexOf(".catch", start));
    expect(capture).toContain("variantId: item.variantId");
    expect(capture).toContain("cartTotal: subtotal");
    expect(capture).not.toContain("priceAmount");
  });

  it("requires a signed-in caller and stores the server total when prices differ", () => {
    const source = readFileSync("base44/functions/captureCheckoutSession/entry.ts", "utf8");
    expect(source).toContain("requireSignedIn");
    expect(source).toContain("clientCartTotalDecision");
    expect(source).toContain("price_mismatch");
    expect(source).not.toContain("if (!decision.ok)");
    expect(source).not.toContain("cart_total: cartTotal");
    expect(source).not.toContain("cart_total: body.cartTotal");
    expect(source).not.toContain("allowUnauthenticated");
  });
});
