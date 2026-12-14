import { timingSafeEqual } from "./shopifyWebhookAuth.ts";

const DEFAULT_TOLERANCE_SECONDS = 300;

function hexFromBuffer(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Stripe's stripe-signature header can carry more than one v1 signature.
 * Every candidate is compared in constant time. A missing secret fails closed.
 */
export async function verifyStripeSignature(
  secret: string | null | undefined,
  header: string | null | undefined,
  rawBody: string,
  nowSeconds = Date.now() / 1000,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
): Promise<boolean> {
  if (!secret || !header || !rawBody) return false;
  const pairs = header.split(",").map((part) => {
    const index = part.indexOf("=");
    return index === -1 ? ["", ""] : [part.slice(0, index), part.slice(index + 1)];
  });
  const timestamp = Number(pairs.find((pair) => pair[0] === "t")?.[1]);
  const signatures = pairs.filter((pair) => pair[0] === "v1" && pair[1]).map((pair) => pair[1]);
  if (!Number.isFinite(timestamp) || timestamp <= 0 || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${rawBody}`));
  const expected = hexFromBuffer(mac);
  return signatures.some((signature) => timingSafeEqual(expected, signature));
}
