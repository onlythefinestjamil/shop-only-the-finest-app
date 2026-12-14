import { shopifyLookupAllowed, verifyOrderReturn } from '../../shared/verifyCheckoutReturn.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';
import { SHOPIFY_ALLOW_PRODUCTION_ENV, SHOPIFY_STORE_DOMAIN_ENV } from '../../shared/shopifyEnv.ts';

// NOT DEPLOYED. The browser return page calls this, including a guest checkout.
// A client token is only a lookup key. Paid status, email, and totals come from Shopify.
// SHOPIFY_ADMIN_ACCESS_TOKEN is read from the environment and is never committed.
export default async function verifyCheckoutReturn(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return Response.json({ verified: false, reason: "temporarily_unavailable" }, { status: 405 });
  }
  let body: Record<string, string> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = parseFunctionInput("verifyCheckoutReturn", body);
  if (!parsed.ok) return Response.json({ verified: false, reason: "missing" }, { status: 400 });
  body = parsed.data;
  const domain = shopifyLookupAllowed(
    Deno.env.get(SHOPIFY_STORE_DOMAIN_ENV),
    Deno.env.get(SHOPIFY_ALLOW_PRODUCTION_ENV),
  );
  const adminToken = Deno.env.get("SHOPIFY_ADMIN_ACCESS_TOKEN");
  if (!domain.ok || !adminToken) {
    return Response.json(verifyOrderReturn(body, { configured: false }));
  }
  try {
    const provider = await lookupShopifyOrder({
      domain: domain.domain,
      token: adminToken,
      checkoutToken: body.checkout_token || "",
      orderReference: body.order_reference || "",
    });
    return Response.json(verifyOrderReturn(body, provider));
  } catch {
    return Response.json(verifyOrderReturn(body, { unavailable: true }));
  }
}

async function lookupShopifyOrder({ domain, token, checkoutToken, orderReference }) {
  const params = new URLSearchParams({ status: "any", limit: "1" });
  if (checkoutToken) params.set("checkout_token", checkoutToken);
  else params.set("name", orderReference);
  const response = await fetch(`https://${domain}/admin/api/2024-10/orders.json?${params}`, {
    signal: AbortSignal.timeout(10000),
    headers: { "X-Shopify-Access-Token": token },
  });
  if (!response.ok) return { unavailable: true };
  const data = await response.json();
  const order = data?.orders?.[0];
  if (!order) return { found: false };
  const financial = String(order.financial_status || "");
  const status = financial === "paid" || financial === "authorized" || financial === "pending" ? financial : "unknown";
  return {
    found: true,
    expired: false,
    status,
    email: order.email,
    order_reference: order.id != null ? String(order.id) : orderReference,
    display_order_number: order.name || null,
    line_items: (order.line_items || []).map((item) => ({
      variant_id: item.variant_id != null ? String(item.variant_id) : "",
      quantity: Number(item.quantity) || 0,
    })),
    currency: order.currency || "USD",
    total_amount: Number(order.total_price) || 0,
  };
}
