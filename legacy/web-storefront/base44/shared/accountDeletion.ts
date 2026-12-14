export type DeletableMember = {
  stripe_subscription_id?: string | null;
  membership_status?: string | null;
} | null | undefined;

/**
 * What a confirmed deletion is allowed to touch.
 * Stripe billing is never cancelled or refunded here.
 */
/** IDs and counts only. Never include email, name, or address. */
export function buildDeletionAudit(input: {
  userId: string;
  at?: string;
  memberIds: string[];
  shippingAddressIds: string[];
  subscriberIds: string[];
  waitlistIds: string[];
  authUserDeleted: boolean;
  shopifyCustomerId?: string;
}) {
  return {
    actor_user_id: input.userId,
    at: input.at || new Date().toISOString(),
    action: "delete_account",
    removed: {
      member_subscriber_ids: input.memberIds,
      shipping_address_ids: input.shippingAddressIds,
      subscriber_ids: input.subscriberIds,
      waitlist_ids: input.waitlistIds,
      auth_user_id: input.authUserDeleted ? input.userId : "",
      shopify_customer_id: input.shopifyCustomerId || "",
    },
  };
}

export function deletionTargets(input: {
  shopifyCustomerId?: string | null;
  shopifyReady: boolean;
  klaviyoReady: boolean;
}) {
  return {
    stripe: "unchanged" as const,
    base44Login: "delete_user_record" as const,
    shopify: input.shopifyReady && input.shopifyCustomerId ? "delete_customer" as const : "skipped_not_configured" as const,
    klaviyo: input.klaviyoReady ? "suppress_profile" as const : "skipped_not_configured" as const,
  };
}

/** Paid billing is not changed by account deletion. */
export function accountDeletionBlockReason(member: DeletableMember): "paid_membership" | null {
  if (!member) return null;
  if (member.stripe_subscription_id) return "paid_membership";
  if (member.membership_status === "active") return "paid_membership";
  return null;
}
