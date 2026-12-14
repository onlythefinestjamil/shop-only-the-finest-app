import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildDeletionAudit } from "../base44/shared/accountDeletion.ts";

function filesUnder(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) filesUnder(full, acc);
    else if (/\.(js|jsx|ts|tsx)$/.test(name)) acc.push(full);
  }
  return acc;
}

describe("security review follow-ups", () => {
  it("does not let the storefront call the admin-only affiliate recorder", () => {
    const hits = filesUnder("src").filter((file) => readFileSync(file, "utf8").includes("recordAffiliateOrder"));
    expect(hits).toEqual([]);
    const webhook = readFileSync("base44/functions/shopifyOrderWebhook/entry.ts", "utf8");
    expect(webhook).toContain("recordVerifiedAffiliateOrder");
    expect(webhook).not.toContain("recordAffiliateOrder");
  });

  it("does not trust the x-base44-automation header for commission updates", () => {
    const source = readFileSync("base44/functions/updateAffiliateCommissionRates/entry.ts", "utf8");
    expect(source).toContain("requireAdminOrAutomation");
    expect(source).toContain("AUTOMATION_SECRET_ENV");
    expect(source).toContain("commissionRateChange");
    expect(source).not.toContain("newTier.rate > currentRate");
    expect(source).not.toContain("x-base44-automation");
  });

  it("checks the affiliate recorder caller and fails closed without a webhook secret", () => {
    const recorder = readFileSync("base44/functions/recordAffiliateOrder/entry.ts", "utf8");
    const webhook = readFileSync("base44/functions/shopifyOrderWebhook/entry.ts", "utf8");
    const verify = readFileSync("base44/shared/webhookSecurity.ts", "utf8");
    expect(recorder).toContain("isAdminUser(user)");
    expect(recorder).toContain("verifyShopifyWebhook");
    expect(recorder).not.toContain("await req.json()");
    expect(webhook).toContain("verifyShopifyWebhook");
    expect(webhook).not.toContain("skipping HMAC");
    expect(verify).toContain('if (typeof secret !== "string" || secret.length === 0) return false;');
  });

  it("assigns affiliate codes on the server and does not let the form set status", () => {
    const form = readFileSync("src/pages/Ambassador.jsx", "utf8");
    const admin = readFileSync("src/pages/AffiliateAdmin.jsx", "utf8");
    const dashboard = readFileSync("src/pages/AffiliateDashboard.jsx", "utf8");
    const signup = readFileSync("base44/functions/submitAffiliateApplication/entry.ts", "utf8");
    const approve = readFileSync("base44/functions/approveAffiliate/entry.ts", "utf8");
    const slug = readFileSync("base44/functions/updateAffiliateSlug/entry.ts", "utf8");
    expect(form).toContain('invoke("submitAffiliateApplication"');
    expect(form).not.toContain("entities.Affiliate.create");
    expect(form).not.toContain("commission_rate:");
    expect(admin).toContain('invoke("approveAffiliate"');
    expect(admin).not.toContain('status: "approved"');
    expect(dashboard).toContain('invoke("updateAffiliateSlug"');
    expect(signup).toContain("affiliateApplicationFromBody");
    expect(signup).not.toContain("body.status");
    expect(approve).toContain("requireAdmin");
    expect(approve).toContain("affiliateCodeConflict");
    expect(approve).toContain("commission_rate: 10");
    expect(slug).toContain("affiliateCodeConflict");
    expect(slug).toContain("emailsMatch");
    expect(slug).not.toContain("x-base44-automation");
    const clicks = readFileSync("base44/functions/trackAffiliateClick/entry.ts", "utf8");
    expect(clicks).toContain("affiliate click refused");
    expect(clicks).not.toContain("affiliates[0]");
  });

  it("writes an account-deletion audit with ids only", () => {
    const audit = buildDeletionAudit({
      userId: "user_1",
      at: "2026-12-12T00:00:00.000Z",
      memberIds: ["mem_1"],
      shippingAddressIds: ["addr_1"],
      subscriberIds: [],
      waitlistIds: ["wait_1"],
      authUserDeleted: true,
      shopifyCustomerId: "gid://shopify/Customer/9",
    });
    const serialized = JSON.stringify(audit);
    expect(audit.actor_user_id).toBe("user_1");
    expect(audit.removed.member_subscriber_ids).toEqual(["mem_1"]);
    expect(serialized).not.toMatch(/email|@|address1|phone/i);
    const handler = readFileSync("base44/functions/deleteAccount/entry.ts", "utf8");
    expect(handler).toContain("buildDeletionAudit");
    expect(handler).toContain("account_deletion_audit");
  });
});
