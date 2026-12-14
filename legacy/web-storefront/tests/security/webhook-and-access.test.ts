import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  classifyApproved,
  commissionRateChange,
  computeCommissionAmount,
  mapShopifyAdminOrder,
  parseShopifyOrder,
  readAdminOrderRequest,
  recordVerifiedAffiliateOrder,
  resolveCommissionRate,
  type AffiliateStore,
} from "../../base44/shared/affiliateOrderSecurity.ts";
import {
  affiliateApplicationFromBody,
  affiliateCodeConflict,
  discountCodeForRef,
} from "../../base44/shared/affiliateIdentity.ts";
import {
  hasWebhookReceipt,
  isAdminUser,
  isSafeEmail,
  normalizeIdempotencyKey,
  timingSafeEqualText,
  verifyShopifyWebhook,
  verifyStripeWebhook,
} from "../../base44/shared/webhookSecurity.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SYNTHETIC_SHOPIFY_SECRET = "synthetic-shopify-webhook-secret";
const SYNTHETIC_STRIPE_SECRET = "synthetic-stripe-webhook-secret";

function shopifySignature(secret: string, rawBody: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
}

function stripeHeader(secret: string, rawBody: string, timestamp: number): string {
  const digest = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`, "utf8").digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

function buggyAdminCheck(user: { role?: string } | null): boolean {
  const negated = !user?.role;
  return negated === "admin";
}

test("Shopify HMAC accepts a signature over the raw body", () => {
  const rawBody = '{"id":1001,"total_price":"20.00"}';
  const signature = shopifySignature(SYNTHETIC_SHOPIFY_SECRET, rawBody);
  assert.equal(verifyShopifyWebhook(SYNTHETIC_SHOPIFY_SECRET, rawBody, signature), true);
});

test("Shopify HMAC rejects a missing secret, a missing signature, and a tampered body", () => {
  const rawBody = '{"id":1001,"total_price":"20.00"}';
  const signature = shopifySignature(SYNTHETIC_SHOPIFY_SECRET, rawBody);
  assert.equal(verifyShopifyWebhook(undefined, rawBody, signature), false);
  assert.equal(verifyShopifyWebhook("", rawBody, signature), false);
  assert.equal(verifyShopifyWebhook(SYNTHETIC_SHOPIFY_SECRET, rawBody, null), false);
  assert.equal(verifyShopifyWebhook(SYNTHETIC_SHOPIFY_SECRET, rawBody, ""), false);
  assert.equal(verifyShopifyWebhook(SYNTHETIC_SHOPIFY_SECRET, `${rawBody} `, signature), false);
  assert.equal(verifyShopifyWebhook("different-synthetic-secret", rawBody, signature), false);
});

test("timing-safe compare rejects different lengths without throwing", () => {
  assert.equal(timingSafeEqualText("abcd", "abc"), false);
  assert.equal(timingSafeEqualText("abcd", "abce"), false);
  assert.equal(timingSafeEqualText("abcd", "abcd"), true);
});

test("Stripe signature accepts a current v1 signature and a rotated second v1", () => {
  const rawBody = '{"id":"evt_synthetic_1234","type":"checkout.session.completed"}';
  const now = 1_700_000_000;
  const header = stripeHeader(SYNTHETIC_STRIPE_SECRET, rawBody, now);
  assert.deepEqual(
    verifyStripeWebhook({
      secret: SYNTHETIC_STRIPE_SECRET,
      rawBody,
      signatureHeader: `t=${now},v1=0000000000000000000000000000000000000000000000000000000000000000,${header.slice(header.indexOf("v1="))}`,
      nowSeconds: now,
    }),
    { ok: true },
  );
});

test("Stripe signature rejects a missing secret, a stale timestamp, and a bad v1", () => {
  const rawBody = '{"id":"evt_synthetic_1234","type":"checkout.session.completed"}';
  const now = 1_700_000_000;
  const header = stripeHeader(SYNTHETIC_STRIPE_SECRET, rawBody, now);
  assert.equal(verifyStripeWebhook({ secret: "", rawBody, signatureHeader: header, nowSeconds: now }).ok, false);
  assert.equal(
    verifyStripeWebhook({ secret: undefined, rawBody, signatureHeader: header, nowSeconds: now }).reason,
    "missing_secret",
  );
  assert.equal(
    verifyStripeWebhook({
      secret: SYNTHETIC_STRIPE_SECRET,
      rawBody,
      signatureHeader: header,
      nowSeconds: now + 301,
    }).reason,
    "stale_timestamp",
  );
  assert.equal(
    verifyStripeWebhook({
      secret: SYNTHETIC_STRIPE_SECRET,
      rawBody,
      signatureHeader: `t=${now},v1=${"ab".repeat(32)}`,
      nowSeconds: now,
    }).reason,
    "invalid_signature",
  );
  assert.equal(verifyStripeWebhook({
    secret: SYNTHETIC_STRIPE_SECRET,
    rawBody,
    signatureHeader: "",
    nowSeconds: now,
  }).reason, "missing_signature");
});

test("admin check allows only an exact admin role", () => {
  assert.equal(isAdminUser({ role: "admin" }), true);
  assert.equal(isAdminUser({ role: "user" }), false);
  assert.equal(isAdminUser({ role: "Admin" }), false);
  assert.equal(isAdminUser(null), false);
  assert.equal(isAdminUser(undefined), false);
  assert.equal(isAdminUser({}), false);
});

test("the old negated role comparison never denies anyone", () => {
  assert.equal(buggyAdminCheck({ role: "admin" }), false);
  assert.equal(buggyAdminCheck({ role: "user" }), false);
  assert.equal(buggyAdminCheck(null), false);
});

test("order totals come from Shopify total_price, not a client order_amount", () => {
  const parsed = parseShopifyOrder({
    id: 1001,
    total_price: "25.50",
    order_amount: 99999,
    discount_codes: [{ code: "otf-test10" }],
    note_attributes: [{ name: "ref", value: "Test-Ref" }],
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok || parsed.zeroValue) throw new Error("expected a priced order");
  assert.equal(parsed.facts.orderAmount, 25.5);
  assert.deepEqual(parsed.facts.discountCodes, ["OTF-TEST10"]);
  assert.equal(parsed.facts.refCode, "test-ref");
  assert.equal(Object.hasOwn(parsed.facts, "order_amount"), false);
});

test("a client order amount without a server total is rejected", () => {
  const parsed = parseShopifyOrder({ id: "1001", order_amount: 40 });
  assert.deepEqual(parsed, { ok: false, error: "Missing server order total" });
});

test("admin order requests keep only the order id", () => {
  const request = readAdminOrderRequest({ shopify_order_id: "gid://shopify/Order/555", order_amount: 1, discount_code: "FREE" });
  assert.deepEqual(request, { ok: true, shopifyOrderId: "555" });
  assert.equal(readAdminOrderRequest({ shopify_order_id: "../admin" }).ok, false);
  assert.equal(readAdminOrderRequest({ order_amount: 10 }).ok, false);
});

test("Shopify Admin order mapping ignores client amounts", () => {
  const parsed = mapShopifyAdminOrder("555", {
    order_amount: 1,
    totalPriceSet: { shopMoney: { amount: "18.00" } },
    discountCodes: ["SAVE10"],
    customAttributes: [{ key: "ref", value: "member-1" }],
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok || parsed.zeroValue) throw new Error("expected a priced order");
  assert.equal(parsed.facts.orderAmount, 18);
  assert.deepEqual(parsed.facts.discountCodes, ["SAVE10"]);
  assert.equal(parsed.facts.refCode, "member-1");
});

test("commission is capped at the revenue tier, not at 100", () => {
  assert.equal(computeCommissionAmount(40, 10), 4);
  assert.equal(computeCommissionAmount(40, 0), 0);
  assert.equal(computeCommissionAmount(40, null), 4);
  assert.equal(resolveCommissionRate(100, 0), 10);
  assert.equal(resolveCommissionRate(100, 5000), 20);
  assert.equal(computeCommissionAmount(40, 100, 5000), 8);
  assert.equal(computeCommissionAmount(40, 13, 500), 5.2);
  assert.throws(() => computeCommissionAmount(40, -1), /Invalid commission rate/);
  assert.deepEqual(commissionRateChange(0, 100), { next: 10, direction: "down", label: "Starter" });
  assert.deepEqual(commissionRateChange(5000, 10), { next: 20, direction: "up", label: "Elite" });
  assert.deepEqual(commissionRateChange(500, 13), { next: 13, direction: "same", label: "Rising" });
});

test("recording uses the server amount once and ignores duplicates", async () => {
  const orders: Array<Record<string, unknown>> = [];
  const updates: Array<Record<string, unknown>> = [];
  const store: AffiliateStore = {
    async findApprovedByDiscountCode(code) {
      assert.equal(code, "OTF-TEST10");
      return {
        kind: "one",
        affiliate: {
          id: "aff_1",
          status: "approved",
          email: "affiliate@example.com",
          full_name: "Synthetic Affiliate",
          ref_code: "test-ref",
          discount_code: "OTF-TEST10",
          commission_rate: 10,
          sales_count: 1,
          revenue_generated: 10,
          commission_earned: 1,
        },
      };
    },
    async findApprovedByRefCode() {
      throw new Error("ref lookup should not run after a discount match");
    },
    async hasOrder(id) {
      return orders.some((order) => order.shopify_order_id === id);
    },
    async createOrder(row) {
      orders.push(row);
    },
    async updateAffiliate(_id, patch) {
      updates.push(patch);
    },
  };

  const facts = {
    shopifyOrderId: "1001",
    orderAmount: 25.5,
    discountCodes: ["OTF-TEST10"],
    refCode: "test-ref",
  };
  const first = await recordVerifiedAffiliateOrder(store, facts);
  assert.equal(first.status, "recorded");
  if (first.status !== "recorded") return;
  assert.equal(first.order.order_amount, 25.5);
  assert.equal(first.order.commission_amount, 2.55);
  assert.equal(first.order.attribution, "both");
  assert.equal(first.order.affiliate_email, "affiliate@example.com");
  assert.equal(first.order.paid, false);
  assert.deepEqual(updates, [{ sales_count: 2, revenue_generated: 35.5, commission_earned: 3.55 }]);

  const second = await recordVerifiedAffiliateOrder(store, facts);
  assert.deepEqual(second, { status: "skipped", reason: "duplicate_order" });
  assert.equal(orders.length, 1);
});

test("recording skips an unknown affiliate and does not write", async () => {
  let writes = 0;
  const store: AffiliateStore = {
    async findApprovedByDiscountCode() {
      return { kind: "none" };
    },
    async findApprovedByRefCode() {
      return { kind: "none" };
    },
    async hasOrder() {
      return false;
    },
    async createOrder() {
      writes += 1;
    },
    async updateAffiliate() {
      writes += 1;
    },
  };
  const result = await recordVerifiedAffiliateOrder(store, {
    shopifyOrderId: "1002",
    orderAmount: 10,
    discountCodes: ["NOPE"],
    refCode: null,
  });
  assert.deepEqual(result, { status: "skipped", reason: "no_affiliate" });
  assert.equal(writes, 0);
});

test("an ambiguous approved code is not attributed", async () => {
  let writes = 0;
  const lines: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  const store: AffiliateStore = {
    async findApprovedByDiscountCode() {
      return { kind: "many", count: 2 };
    },
    async findApprovedByRefCode() {
      throw new Error("ref lookup should not run after an ambiguous discount code");
    },
    async hasOrder() {
      return false;
    },
    async createOrder() {
      writes += 1;
    },
    async updateAffiliate() {
      writes += 1;
    },
  };
  try {
    const result = await recordVerifiedAffiliateOrder(store, {
      shopifyOrderId: "1003",
      orderAmount: 20,
      discountCodes: ["OTF-SHARED10"],
      refCode: "shared",
    });
    assert.deepEqual(result, { status: "skipped", reason: "ambiguous_code" });
    assert.equal(writes, 0);
    assert.match(lines.join("\n"), /2 approved rows share discount_code OTF-SHARED10/);
    assert.deepEqual(classifyApproved([
      { id: "a", status: "approved" },
      { id: "b", status: "approved" },
    ]), { kind: "many", count: 2 });
    assert.equal(classifyApproved([{ id: "a", status: "pending" }]).kind, "none");
  } finally {
    console.error = original;
  }
});

test("applications ignore a client status and rate, and codes must be unique", () => {
  const created = affiliateApplicationFromBody({
    full_name: "Synthetic Ambassador",
    email: "ambassador@example.com",
    instagram: "@synthetic",
    status: "approved",
    commission_rate: 100,
    ref_code: "stolen",
    discount_code: "OTF-STOLEN10",
    revenue_generated: 99999,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.row.status, "pending");
  assert.equal(created.row.commission_rate, 10);
  assert.equal(created.row.revenue_generated, 0);
  assert.equal("ref_code" in created.row, false);
  assert.equal(discountCodeForRef("synthetic", 10), "OTF-SYNTHETI10");
  assert.equal(affiliateCodeConflict(
    [{ id: "other", ref_code: "Synthetic" }],
    "synthetic",
    "OTF-SYNTHET10",
    "self",
  ), "ref_code");
  assert.equal(affiliateCodeConflict(
    [{ id: "self", ref_code: "synthetic", discount_code: "OTF-SYNTHET10" }],
    "synthetic",
    "OTF-SYNTHET10",
    "self",
  ), null);
});

test("webhook receipt idempotency reports duplicates and accepts a new delivery", async () => {
  const rows: Array<Record<string, string>> = [];
  const store = {
    async filter(query: Record<string, string>) {
      return rows.filter((row) => Object.entries(query).every(([key, value]) => row[key] === value));
    },
    async create(row: Record<string, string>) {
      rows.push(row);
    },
  };
  assert.equal(await hasWebhookReceipt(store, "shopify", "wh_12345678", "1001"), false);
  await store.create({ provider: "shopify", webhook_id: "wh_12345678", order_id: "1001", topic: "orders/create" });
  assert.equal(await hasWebhookReceipt(store, "shopify", "wh_12345678", null), true);
  assert.equal(await hasWebhookReceipt(store, "shopify", "wh_87654321", "1001"), true);
  assert.equal(normalizeIdempotencyKey("evt_synthetic"), "evt_synthetic");
  assert.equal(normalizeIdempotencyKey("short"), null);
  assert.equal(normalizeIdempotencyKey("../secret"), null);
});

test("email validation accepts a normal address and rejects control characters", () => {
  assert.equal(isSafeEmail("member@example.com"), true);
  assert.equal(isSafeEmail("bad\n@example.com"), false);
  assert.equal(isSafeEmail("not-an-email"), false);
});

test("webhook handlers fail closed and the Klaviyo check is a real comparison", () => {
  const shopifyOrder = fs.readFileSync(path.join(root, "base44/functions/shopifyOrderWebhook/entry.ts"), "utf8");
  const shopifyProduct = fs.readFileSync(path.join(root, "base44/functions/shopifyProductWebhook/entry.ts"), "utf8");
  const stripe = fs.readFileSync(path.join(root, "base44/functions/stripeWebhook/entry.ts"), "utf8");
  const affiliate = fs.readFileSync(path.join(root, "base44/functions/recordAffiliateOrder/entry.ts"), "utf8");
  const klaviyo = fs.readFileSync(path.join(root, "base44/functions/syncSubscribersToKlaviyo/entry.ts"), "utf8");

  for (const source of [shopifyOrder, shopifyProduct]) {
    assert.match(source, /verifyShopifyWebhook/);
    assert.doesNotMatch(source, /skipping HMAC/);
    assert.doesNotMatch(source, /return true/);
  }
  assert.match(stripe, /verifyStripeWebhook/);
  assert.doesNotMatch(stripe, /!== parts\.v1/);
  assert.match(affiliate, /readAdminOrderRequest/);
  assert.match(affiliate, /isAdminUser/);
  assert.doesNotMatch(affiliate, /order_amount\s*\*/);
  assert.doesNotMatch(affiliate, /req\.json\(/);
  assert.match(klaviyo, /isAdmin\(user\)|isAdminUser\(user\)/);
  assert.doesNotMatch(klaviyo, /!user\?\.role/);
});

test("proposed entity rules are owner-scoped or admin-only and are not applied", () => {
  assert.equal(fs.existsSync(path.join(root, "base44/entities/WebhookReceipt.jsonc")), false);
  const entityDir = path.join(root, "base44/proposed-rls/pr-2-not-applied");
  const files = fs.readdirSync(entityDir).filter((name) => name.endsWith(".jsonc"));
  const entities = new Map(files.map((name) => {
    const entity = JSON.parse(fs.readFileSync(path.join(entityDir, name), "utf8"));
    return [entity.name || name.replace(/\.jsonc$/, ""), entity];
  }));

  const ruleFiles = [
    "AbandonedCheckout",
    "Affiliate",
    "AffiliateClick",
    "AffiliateOrder",
    "AmbassadorApplication",
    "CollabDesignerApplication",
    "DesignDraft",
    "DesignSubmission",
    "DesignVote",
    "LookbookPost",
    "LuxuryDrop",
    "MemberReward",
    "MemberShippingAddress",
    "QuarterlyBoxShipment",
    "Subscriber",
    "User",
    "Visit",
    "WaitlistSignup",
  ];
  assert.equal(ruleFiles.length, 18);
  for (const name of ruleFiles) {
    assert.equal(entities.has(name), true, name);
    const livePath = path.join(root, "base44/entities", `${name}.jsonc`);
    const live = fs.readFileSync(livePath, "utf8");
    assert.equal(live.includes("\n  \"rls\""), false, `${name} must stay not applied`);
  }
  assert.equal(entities.has("WebhookReceipt"), true);

  assert.equal(entities.has("User"), true);
  assert.equal(entities.get("User").rls, undefined);
  assert.equal(entities.get("User").properties.role.rls.create.user_condition.role, "admin");
  assert.equal(entities.get("User").properties.role.rls.update.user_condition.role, "admin");

  const adminOnlyRead = [
    "AffiliateClick",
    "Subscriber",
    "Visit",
    "WaitlistSignup",
    "WebhookReceipt",
  ];
  for (const name of adminOnlyRead) {
    assert.equal(entities.get(name).rls.read.user_condition.role, "admin", name);
    assert.equal(entities.get(name).rls.create.user_condition?.role === "admin" || entities.get(name).rls.create === true, true, name);
  }

  for (const [name, entity] of entities) {
    if (name === "User") continue;
    for (const operation of ["create", "read", "update", "delete"]) {
      assert.notEqual(entity.rls?.[operation], undefined, `${name}.${operation} is missing`);
    }
  }

  const shipping = entities.get("MemberShippingAddress");
  assert.equal(shipping.rls.read.$or[0]["data.email"], "{{user.email}}");
  assert.equal(shipping.rls.read.$or[2].user_condition.role, "admin");
  assert.equal(shipping.properties.email.rls.update.user_condition.role, "admin");

  const reward = entities.get("MemberReward");
  assert.equal(reward.rls.create.user_condition.role, "admin");
  assert.equal(reward.properties.points.rls.update.user_condition.role, "admin");

  const cart = entities.get("AbandonedCheckout");
  assert.equal(cart.rls.update.user_condition.role, "admin");
  assert.equal(cart.properties.cart_total.rls.create.user_condition.role, "admin");

  const affiliate = entities.get("Affiliate");
  assert.equal(affiliate.properties.commission_rate.rls.update.user_condition.role, "admin");
  assert.equal(affiliate.properties.commission_earned.rls.create.user_condition.role, "admin");
  assert.equal(affiliate.properties.status.rls.update.user_condition.role, "admin");

  const order = entities.get("AffiliateOrder");
  assert.equal(typeof order.properties.affiliate_email, "object");
  assert.equal(order.properties.commission_amount.rls.write, undefined);
  assert.equal(order.properties.order_amount.rls.update.user_condition.role, "admin");
  assert.equal(order.rls.read.$or[0]["data.affiliate_email"], "{{user.email}}");

  assert.equal(entities.get("LookbookPost").rls.read, true);
  assert.equal(entities.get("LookbookPost").rls.create.user_condition.role, "admin");
  assert.equal(entities.get("Subscriber").rls.create, true);
  const liveMember = JSON.parse(fs.readFileSync(path.join(root, "base44/entities/MemberSubscriber.jsonc"), "utf8"));
  assert.equal(liveMember.rls.create.user_condition.role, "admin");
});
