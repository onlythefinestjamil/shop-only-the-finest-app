import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accountDeletionBlockReason, deletionTargets } from "../base44/shared/accountDeletion.ts";

describe("account deletion coverage", () => {
  it("never changes Stripe and skips external systems that are not configured", () => {
    expect(deletionTargets({ shopifyCustomerId: "", shopifyReady: false, klaviyoReady: false })).toEqual({
      stripe: "unchanged",
      base44Login: "delete_user_record",
      shopify: "skipped_not_configured",
      klaviyo: "skipped_not_configured",
    });
  });

  it("deletes a Shopify customer only when an id and a ready shop are both present", () => {
    expect(deletionTargets({
      shopifyCustomerId: "gid://shopify/Customer/9",
      shopifyReady: true,
      klaviyoReady: true,
    })).toMatchObject({ shopify: "delete_customer", klaviyo: "suppress_profile", stripe: "unchanged" });
    expect(deletionTargets({ shopifyCustomerId: "9", shopifyReady: false, klaviyoReady: true }).shopify).toBe("skipped_not_configured");
  });

  it("lets a free membership be deleted", () => {
    expect(accountDeletionBlockReason(null)).toBeNull();
    expect(accountDeletionBlockReason({ membership_status: "free" })).toBeNull();
    expect(accountDeletionBlockReason({ membership_status: "active" })).toBe("paid_membership");
  });

  it("still blocks paid memberships before any deletion", () => {
    expect(accountDeletionBlockReason({ stripe_subscription_id: "sub_123", membership_status: "active" })).toBe("paid_membership");
    const source = readFileSync("base44/functions/deleteAccount/entry.ts", "utf8");
    expect(source).toContain("accountDeletionBlockReason");
    expect(source).toContain("deletionTargets");
    expect(source).not.toContain("subscriptions/");
    expect(source).not.toContain("stripe.subscriptions");
  });
});
