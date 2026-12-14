/**
 * Shopify orders/create webhook.
 *
 * Register in Shopify Admin → Settings → Notifications → Webhooks.
 * Topic: orders/create. Format: JSON.
 * URL: https://<your-app>.base44.app/functions/shopifyOrderWebhook
 *
 * HMAC-SHA256 over the raw body is required. A missing
 * SHOPIFY_WEBHOOK_SECRET rejects the request.
 * https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
 */

import { createClientFromRequest } from "npm:@base44/sdk@0.8.25";
import { affiliateStoreFromEntities, parseShopifyOrder, recordVerifiedAffiliateOrder } from "../../shared/affiliateOrderSecurity.ts";
import { readFunctionSecret } from "../../shared/readFunctionSecret.ts";
import { hasWebhookReceipt, normalizeIdempotencyKey, saveWebhookReceipt, verifyShopifyWebhook } from "../../shared/webhookSecurity.ts";

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    const rawBody = await req.text();
    const valid = verifyShopifyWebhook(
      readFunctionSecret("SHOPIFY_WEBHOOK_SECRET"),
      rawBody,
      req.headers.get("X-Shopify-Hmac-Sha256"),
    );
    if (!valid) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const webhookId = normalizeIdempotencyKey(req.headers.get("X-Shopify-Webhook-Id"));
    if (!webhookId) {
      return Response.json({ error: "Missing webhook id" }, { status: 400 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = parseShopifyOrder(payload);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const receipts = base44.asServiceRole.entities.WebhookReceipt;
    const orderId = parsed.zeroValue ? parsed.shopifyOrderId : parsed.facts.shopifyOrderId;
    if (await hasWebhookReceipt(receipts, "shopify", webhookId, orderId)) {
      return Response.json({ skipped: true, reason: "Duplicate webhook" });
    }

    if (parsed.zeroValue) {
      await saveWebhookReceipt(receipts, {
        provider: "shopify",
        webhookId,
        orderId,
        topic: "orders/create",
      });
      return Response.json({ skipped: true, reason: "Zero-value order" });
    }

    const result = await recordVerifiedAffiliateOrder(
      affiliateStoreFromEntities(base44.asServiceRole.entities),
      parsed.facts,
    );
    await saveWebhookReceipt(receipts, {
      provider: "shopify",
      webhookId,
      orderId,
      topic: "orders/create",
    });

    if (result.status === "skipped") {
      const reason = result.reason === "duplicate_order"
        ? "Duplicate order"
        : result.reason === "ambiguous_code"
          ? "Ambiguous affiliate code"
          : "No matching affiliate";
      return Response.json({ skipped: true, reason });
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
    console.error("shopifyOrderWebhook failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Failed to process webhook" }, { status: 500 });
  }
});
