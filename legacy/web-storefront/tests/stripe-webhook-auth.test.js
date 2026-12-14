import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verifyStripeSignature } from "../base44/shared/stripeWebhookAuth.ts";

async function sign(secret, timestamp, body) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`));
  return Array.from(new Uint8Array(mac)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

describe("stripe webhook signatures", () => {
  it("fails closed without a secret, header, or body", async () => {
    expect(await verifyStripeSignature("", "t=1,v1=abc", "{}")).toBe(false);
    expect(await verifyStripeSignature("secret", "", "{}")).toBe(false);
    expect(await verifyStripeSignature("secret", "t=1,v1=abc", "")).toBe(false);
  });

  it("accepts a current signature and rejects a tampered body or stale timestamp", async () => {
    const body = '{"id":"evt_1"}';
    const now = 1_700_000_000;
    const signature = await sign("whsec_test", now, body);
    const header = `t=${now},v1=${signature}`;
    expect(await verifyStripeSignature("whsec_test", header, body, now)).toBe(true);
    expect(await verifyStripeSignature("whsec_test", header, '{"id":"evt_2"}', now)).toBe(false);
    expect(await verifyStripeSignature("whsec_test", header, body, now + 301)).toBe(false);
  });

  it("accepts any matching v1 when Stripe sends more than one", async () => {
    const body = "{}";
    const now = 1_700_000_100;
    const signature = await sign("whsec_test", now, body);
    const header = `t=${now},v1=deadbeef,v1=${signature}`;
    expect(await verifyStripeSignature("whsec_test", header, body, now)).toBe(true);
  });

  it("compares every Stripe v1 signature in constant time", () => {
    const source = readFileSync("base44/functions/stripeWebhook/entry.ts", "utf8");
    const helper = readFileSync("base44/shared/webhookSecurity.ts", "utf8");
    expect(source).toContain("verifyStripeWebhook");
    expect(helper).toContain("timingSafeEqualText");
    expect(helper).not.toContain("expectedHex !==");
  });
});
