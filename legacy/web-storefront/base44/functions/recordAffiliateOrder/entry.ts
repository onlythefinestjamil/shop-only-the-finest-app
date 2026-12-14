/**
 * Record an affiliate commission.
 *
 * Callers must be either:
 * - Shopify, proven by HMAC-SHA256 over the raw order body, or
 * - an authenticated admin, who may pass a Shopify order id only.
 *
 * Order totals are taken from the signed Shopify payload or the Shopify
 * Admin API. A client-supplied order_amount is never used.
 */

import { createClientFromRequest } from "npm:@base44/sdk@0.8.25";
import { shopifyAdminQuery } from "../../shared/shopifyMembershipAdmin.ts";
import {
  affiliateStoreFromEntities,
  mapShopifyAdminOrder,
  parseShopifyOrder,
  readAdminOrderRequest,
  recordVerifiedAffiliateOrder,
} from "../../shared/affiliateOrderSecurity.ts";
import { readFunctionSecret } from "../../shared/readFunctionSecret.ts";
import {
  hasWebhookReceipt,
  isAdminUser,
  normalizeIdempotencyKey,
  saveWebhookReceipt,
  verifyShopifyWebhook,
} from "../../shared/webhookSecurity.ts";

async function loadShopifyOrder(shopifyOrderId: string) {
  const data = await shopifyAdminQuery(
    `query AffiliateOrderTotal($id: ID!) {
      order(id: $id) {
        totalPriceSet { shopMoney { amount } }
        discountCodes
        customAttributes { key value }
      }
    }`,
    { id: `gid://shopify/Order/${shopifyOrderId}` },
  );
  return mapShopifyAdminOrder(shopifyOrderId, data?.order ?? null);
}

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const rawBody = await req.text();
    if (!rawBody) {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const webhookVerified = verifyShopifyWebhook(
      readFunctionSecret("SHOPIFY_WEBHOOK_SECRET"),
      rawBody,
      req.headers.get("X-Shopify-Hmac-Sha256"),
    );

    const base44 = createClientFromRequest(req);
    if (!webhookVerified) {
      const user = await base44.auth.me().catch((error) => (error?.status === 401 ? null : Promise.reject(error)));
      if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
      if (!isAdminUser(user)) return Response.json({ error: "Admin access required" }, { status: 403 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = webhookVerified ? parseShopifyOrder(payload) : await (async () => {
      const request = readAdminOrderRequest(payload);
      if (!request.ok) return request;
      try {
        return await loadShopifyOrder(request.shopifyOrderId);
      } catch (error) {
        console.error("Shopify order lookup failed", error instanceof Error ? error.message : "unknown");
        return { ok: false as const, error: "Order total could not be verified from Shopify", status: 502 as const };
      }
    })();

    if (!parsed.ok) {
      const status = "status" in parsed && parsed.status ? parsed.status : 400;
      return Response.json({ error: parsed.error }, { status });
    }

    const webhookId = webhookVerified
      ? normalizeIdempotencyKey(req.headers.get("X-Shopify-Webhook-Id"))
      : null;
    if (webhookVerified && !webhookId) {
      return Response.json({ error: "Missing webhook id" }, { status: 400 });
    }

    const receipts = base44.asServiceRole.entities.WebhookReceipt;
    const orderId = parsed.zeroValue ? parsed.shopifyOrderId : parsed.facts.shopifyOrderId;
    const receiptId = webhookId || `admin-order-${orderId}`;
    if (await hasWebhookReceipt(receipts, "shopify", receiptId, orderId)) {
      return Response.json({ skipped: true, reason: "Duplicate order" });
    }

    if (parsed.zeroValue) {
      await saveWebhookReceipt(receipts, { provider: "shopify", webhookId: receiptId, orderId, topic: "orders/create" });
      return Response.json({ skipped: true, reason: "Zero-value order" });
    }

    const result = await recordVerifiedAffiliateOrder(
      affiliateStoreFromEntities(base44.asServiceRole.entities),
      parsed.facts,
    );
    await saveWebhookReceipt(receipts, { provider: "shopify", webhookId: receiptId, orderId, topic: "orders/create" });

    if (result.status === "skipped") {
      if (result.reason === "ambiguous_code" && !webhookVerified) {
        return Response.json({ error: "Ambiguous affiliate code" }, { status: 409 });
      }
      if (result.reason === "duplicate_order" || webhookVerified) {
        const reason = result.reason === "duplicate_order"
          ? "Duplicate order"
          : result.reason === "ambiguous_code"
            ? "Ambiguous affiliate code"
            : "No matching affiliate";
        return Response.json({ skipped: true, reason });
      }
      return Response.json({ error: "No matching approved affiliate found" }, { status: 404 });
    }

    return Response.json({
      success: true,
      shopify_order_id: result.order.shopify_order_id,
      affiliate_id: result.order.affiliate_id,
      order_amount: result.order.order_amount,
      commission_amount: result.order.commission_amount,
      attribution: result.order.attribution,
    });
  } catch (error) {
    console.error("recordAffiliateOrder failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Failed to record affiliate order" }, { status: 500 });
  }
});
