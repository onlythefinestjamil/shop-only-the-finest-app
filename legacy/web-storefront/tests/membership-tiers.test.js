import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  canonicalTierId,
  legacyTierAliases,
  membershipTiers,
  paidTierIds,
  tierLabel,
  tierRank,
} from "../base44/shared/membershipTiers.ts";

describe("membership tiers", () => {
  it("uses one id list for billing and labels", () => {
    expect(Object.keys(membershipTiers)).toEqual([
      "inner_circle",
      "otf_member",
      "certified_finest",
      "legacy_dropbox",
      "elite_vault",
    ]);
    expect(paidTierIds()).toEqual(["otf_member", "certified_finest", "legacy_dropbox", "elite_vault"]);
    expect(tierLabel("otf_member")).toBe("OTF Member");
    expect(tierRank("elite_vault")).toBeGreaterThan(tierRank("inner_circle"));
  });

  it("attaches a Stripe price secret to each paid tier only", () => {
    expect(membershipTiers.inner_circle.priceSecret).toBeUndefined();
    for (const id of paidTierIds()) {
      expect(membershipTiers[id].priceSecret).toMatch(/^STRIPE_PRICE_/);
      expect(membershipTiers[id].rank).toBeGreaterThan(0);
    }
  });

  it("maps retired drop names onto canonical tiers", () => {
    expect(canonicalTierId("founding_member")).toBe(legacyTierAliases.founding_member);
    expect(canonicalTierId("vip")).toBe("elite_vault");
    expect(tierRank("vip")).toBe(tierRank("elite_vault"));
    expect(canonicalTierId("not-a-tier")).toBe("inner_circle");
  });

  it("keeps billing on the same module", () => {
    const lifecycle = readFileSync("base44/shared/membershipLifecycle.ts", "utf8");
    expect(lifecycle).toContain("membershipTiers.ts");
    expect(lifecycle).not.toContain("founding_member");
    const drops = readFileSync("src/pages/InnerCircle.jsx", "utf8");
    expect(drops).not.toContain("founding_member");
    expect(drops).not.toContain('"vip"');
  });
});
