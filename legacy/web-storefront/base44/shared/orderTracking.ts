export type TrackingUser = { email?: string | null } | null | undefined;

export function trackingDecision(user: TrackingUser, email: string | null | undefined) {
  if (!user?.email) {
    return { status: 401, body: { error: "Authentication required" } };
  }
  const submitted = String(email || "").trim().toLowerCase();
  if (!submitted || submitted !== user.email.trim().toLowerCase()) {
    return { status: 403, body: { error: "Use the email on your signed-in account." } };
  }
  return {
    status: 200,
    body: {
      available: false,
      reason: "storefront_lookup_unavailable",
      message:
        "Shopify emails your receipt and tracking link. This app does not look orders up by number, and it does not return a shipping address.",
    },
  };
}
