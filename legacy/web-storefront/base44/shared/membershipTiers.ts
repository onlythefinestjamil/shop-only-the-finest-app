/**
 * Canonical membership tiers. Billing, Shopify tags, and the membership
 * page all use these ids. Older drop records may still say founding_member
 * or vip; those aliases resolve here and are not separate products.
 */
export const membershipTiers = {
  inner_circle: { id: "inner_circle", label: "Inner Circle", value: "free", percent: 5, rank: 0 },
  otf_member: { id: "otf_member", label: "OTF Member", value: "member_1499", percent: 10, rank: 1, priceSecret: "STRIPE_PRICE_OTF_MEMBER" },
  certified_finest: { id: "certified_finest", label: "Certified Finest", value: "member_25", percent: 20, rank: 2, priceSecret: "STRIPE_PRICE_CERTIFIED_FINEST" },
  legacy_dropbox: { id: "legacy_dropbox", label: "Legacy Dropbox", value: "member_50", percent: 25, rank: 3, priceSecret: "STRIPE_PRICE_LEGACY_DROPBOX" },
  elite_vault: { id: "elite_vault", label: "OTF Elite Vault", value: "elite_100", percent: 30, rank: 4, priceSecret: "STRIPE_PRICE_ELITE_VAULT" },
} as const;

export type MembershipTierId = keyof typeof membershipTiers;

/** Old names kept so stored drop access still resolves. Not new tiers. */
export const legacyTierAliases = {
  founding_member: "certified_finest",
  vip: "elite_vault",
} as const;

const tierIds = Object.keys(membershipTiers) as MembershipTierId[];

export function canonicalTierId(id: string | null | undefined): MembershipTierId {
  if (id && id in membershipTiers) return id as MembershipTierId;
  if (id && id in legacyTierAliases) return legacyTierAliases[id as keyof typeof legacyTierAliases];
  return "inner_circle";
}

export function tierRank(id: string | null | undefined): number {
  return membershipTiers[canonicalTierId(id)].rank;
}

export function tierLabel(id: string | null | undefined): string {
  return membershipTiers[canonicalTierId(id)].label;
}

export function isKnownTierId(id: string | null | undefined): boolean {
  return Boolean(id && (id in membershipTiers || id in legacyTierAliases || id === "all"));
}

export function paidTierIds(): MembershipTierId[] {
  return tierIds.filter((id) => "priceSecret" in membershipTiers[id]);
}
