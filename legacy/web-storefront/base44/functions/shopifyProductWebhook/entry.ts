/**
 * Shopify products/create and products/update webhook.
 * HMAC-SHA256 over the raw body is required. A missing secret rejects the request.
 * https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
 */

import { createClientFromRequest } from "npm:@base44/sdk@0.8.25";
import { readFunctionSecret } from "../../shared/readFunctionSecret.ts";
import {
  hasWebhookReceipt,
  normalizeIdempotencyKey,
  saveWebhookReceipt,
  verifyShopifyWebhook,
} from "../../shared/webhookSecurity.ts";

function safeToken(value: unknown, max: number): string {
  if (typeof value !== "string" && typeof value !== "number") return "unknown";
  const text = String(value).replace(/[\r\n\t]/g, " ").trim();
  if (!text) return "unknown";
  return text.slice(0, max);
}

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

    let product: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
      }
      product = parsed as Record<string, unknown>;
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const productId = safeToken(product.id, 32);
    if (productId === "unknown" || !/^[A-Za-z0-9_.:-]{1,32}$/.test(productId)) {
      return Response.json({ error: "Invalid product id" }, { status: 400 });
    }

    const topic = safeToken(req.headers.get("X-Shopify-Topic"), 64);
    const base44 = createClientFromRequest(req);
    const receipts = base44.asServiceRole.entities.WebhookReceipt;
    if (await hasWebhookReceipt(receipts, "shopify", webhookId, null)) {
      return Response.json({ skipped: true, reason: "Duplicate webhook" });
    }

    await saveWebhookReceipt(receipts, {
      provider: "shopify",
      webhookId,
      topic,
    });

    console.log(`[Product Webhook] topic=${topic} id=${productId}`);
    return Response.json({
      success: true,
      topic,
      product_id: productId,
      message: "Product event received. Portal fetches live from Shopify — no action needed.",
    });
  } catch (error) {
    console.error("shopifyProductWebhook failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Failed to process webhook" }, { status: 500 });
  }
});
