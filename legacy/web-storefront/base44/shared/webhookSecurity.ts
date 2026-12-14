/**
 * Webhook authenticity helpers.
 *
 * Shopify HMAC (raw body, base64, timing-safe compare, fail closed):
 * https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
 * Delivery id idempotency: X-Shopify-Webhook-Id
 * https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
 *
 * Stripe signature (raw body, timestamp tolerance, v1 HMAC, fail closed):
 * https://docs.stripe.com/webhooks
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const STRIPE_TOLERANCE_SECONDS = 300;

export type StripeVerifyResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "missing_secret"
        | "missing_signature"
        | "missing_body"
        | "missing_timestamp"
        | "stale_timestamp"
        | "missing_v1"
        | "invalid_signature";
    };

export function timingSafeEqualText(left: string, right: string): boolean {
  const provided = Buffer.from(left, "utf8");
  const expected = Buffer.from(right, "utf8");
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

/**
 * Verify a Shopify webhook HMAC over the exact raw body.
 * Returns false when the secret, body, or signature is missing.
 */
export function verifyShopifyWebhook(
  secret: string | null | undefined,
  rawBody: string,
  signatureHeader: string | null | undefined,
): boolean {
  if (typeof secret !== "string" || secret.length === 0) return false;
  if (typeof rawBody !== "string" || rawBody.length === 0) return false;
  if (typeof signatureHeader !== "string" || signatureHeader.length === 0) return false;

  const computed = createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
  return timingSafeEqualText(signatureHeader, computed);
}

/**
 * Verify a Stripe-Signature header against the raw body.
 * Accepts the header when any v1 signature matches. Tolerance defaults to
 * Stripe's 5 minutes and rejects a non-positive tolerance.
 */
export function verifyStripeWebhook(options: {
  secret: string | null | undefined;
  rawBody: string;
  signatureHeader: string | null | undefined;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): StripeVerifyResult {
  const secret = options.secret;
  const rawBody = options.rawBody;
  const signatureHeader = options.signatureHeader;
  if (typeof secret !== "string" || secret.length === 0) return { ok: false, reason: "missing_secret" };
  if (typeof signatureHeader !== "string" || signatureHeader.length === 0) {
    return { ok: false, reason: "missing_signature" };
  }
  if (typeof rawBody !== "string" || rawBody.length === 0) return { ok: false, reason: "missing_body" };

  const tolerance = options.toleranceSeconds ?? STRIPE_TOLERANCE_SECONDS;
  if (!Number.isFinite(tolerance) || tolerance <= 0) return { ok: false, reason: "stale_timestamp" };

  let timestamp: string | null = null;
  const signatures: string[] = [];
  for (const part of signatureHeader.split(",")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key === "t") timestamp = value;
    if (key === "v1" && value) signatures.push(value);
  }

  if (!timestamp || !/^\d+$/.test(timestamp)) return { ok: false, reason: "missing_timestamp" };
  const timestampSeconds = Number(timestamp);
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (!Number.isFinite(nowSeconds) || Math.abs(nowSeconds - timestampSeconds) > tolerance) {
    return { ok: false, reason: "stale_timestamp" };
  }
  if (signatures.length === 0) return { ok: false, reason: "missing_v1" };

  const expectedHex = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`, "utf8").digest("hex");
  let matched = false;
  for (const candidate of signatures) {
    if (timingSafeEqualText(candidate, expectedHex)) matched = true;
  }
  if (!matched) return { ok: false, reason: "invalid_signature" };
  return { ok: true };
}

export function isAdminUser(user: { role?: unknown } | null | undefined): boolean {
  return !!user && user.role === "admin";
}

export function isSafeEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const email = value.trim();
  if (email.length < 3 || email.length > 254) return false;
  if (/[\s\r\n]/.test(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Provider delivery ids (Shopify webhook id, Stripe event id). */
export function normalizeIdempotencyKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]{7,127}$/.test(trimmed)) return null;
  return trimmed;
}

export interface ReceiptStore {
  filter(query: Record<string, string>): Promise<unknown>;
  create(row: Record<string, string>): Promise<unknown>;
}

function resultCount(results: unknown): number {
  if (Array.isArray(results)) return results.length;
  if (results && typeof results === "object" && Array.isArray((results as { items?: unknown[] }).items)) {
    return (results as { items: unknown[] }).items.length;
  }
  return 0;
}

export async function hasWebhookReceipt(
  store: ReceiptStore,
  provider: "shopify" | "stripe",
  webhookId: string,
  orderId?: string | null,
): Promise<boolean> {
  const byDelivery = await store.filter({ provider, webhook_id: webhookId });
  if (resultCount(byDelivery) > 0) return true;
  if (orderId) {
    const byOrder = await store.filter({ provider, order_id: orderId });
    if (resultCount(byOrder) > 0) return true;
  }
  return false;
}

export async function saveWebhookReceipt(
  store: ReceiptStore,
  row: { provider: "shopify" | "stripe"; webhookId: string; orderId?: string | null; topic?: string | null },
): Promise<void> {
  await store.create({
    provider: row.provider,
    webhook_id: row.webhookId,
    order_id: row.orderId || "",
    topic: row.topic || "",
  });
}
