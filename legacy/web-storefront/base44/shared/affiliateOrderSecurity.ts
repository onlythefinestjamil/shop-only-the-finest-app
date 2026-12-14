/**
 * Affiliate commission recording. Order totals come from a verified Shopify
 * payload or the Shopify Admin API, never from a client-supplied amount.
 */
import { isSafeEmail } from "./webhookSecurity.ts";

const MONEY = /^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/;
const MAX_ORDER_AMOUNT = 1_000_000;

export interface AffiliateRecord {
  id: string;
  status?: string | null;
  full_name?: string;
  email?: string;
  ref_code?: string | null;
  discount_code?: string | null;
  commission_rate?: number | null;
  sales_count?: number | null;
  revenue_generated?: number | null;
  commission_earned?: number | null;
}

/** Admin-set ceilings. A row's commission_rate is not trusted above its tier. */
export const COMMISSION_TIERS = [
  { label: "Elite", min: 5000, rate: 20 },
  { label: "Power", min: 2000, rate: 16 },
  { label: "Rising", min: 500, rate: 13 },
  { label: "Starter", min: 0, rate: 10 },
] as const;

export interface ServerOrderFacts {
  shopifyOrderId: string;
  orderAmount: number;
  discountCodes: string[];
  refCode: string | null;
}

export interface AffiliateOrderWrite {
  affiliate_id: string;
  affiliate_email: string;
  ref_code: string;
  discount_code: string;
  shopify_order_id: string;
  order_amount: number;
  commission_amount: number;
  attribution: "referral_link" | "discount_code" | "both";
  paid: false;
}

export type ApprovedMatch =
  | { kind: "none" }
  | { kind: "one"; affiliate: AffiliateRecord }
  | { kind: "many"; count: number };

export interface AffiliateStore {
  findApprovedByDiscountCode(code: string): Promise<ApprovedMatch>;
  findApprovedByRefCode(code: string): Promise<ApprovedMatch>;
  hasOrder(shopifyOrderId: string): Promise<boolean>;
  createOrder(row: AffiliateOrderWrite): Promise<void>;
  updateAffiliate(
    id: string,
    patch: { sales_count: number; revenue_generated: number; commission_earned: number },
  ): Promise<void>;
}

export type RecordResult =
  | { status: "skipped"; reason: "duplicate_order" | "no_affiliate" | "ambiguous_code" }
  | { status: "recorded"; order: AffiliateOrderWrite };

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function normalizeOrderId(value: unknown): string | null {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value <= 0) return null;
    return normalizeOrderId(String(value));
  }
  if (typeof value !== "string") return null;
  const raw = value.trim();
  const gid = raw.match(/^gid:\/\/shopify\/Order\/(\d{1,20})$/);
  const id = gid ? gid[1] : raw;
  if (!/^[1-9]\d{0,19}$/.test(id)) return null;
  return id;
}

export function normalizeDiscountCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code)) return null;
  return code;
}

export function normalizeRefCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(code)) return null;
  return code;
}

export function parseServerMoney(value: unknown): number | null {
  if (typeof value !== "string" || !MONEY.test(value)) return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_ORDER_AMOUNT) return null;
  return roundMoney(amount);
}

function isZeroMoney(value: unknown): boolean {
  return value === 0 || value === "0" || value === "0.0" || value === "0.00";
}

export type ParsedShopifyOrder =
  | { ok: true; zeroValue: true; shopifyOrderId: string }
  | { ok: true; zeroValue: false; facts: ServerOrderFacts }
  | { ok: false; error: string };

/**
 * Read the order total from Shopify's total_price / totalPrice string.
 * `order_amount` is intentionally never read.
 */
export function parseShopifyOrder(body: unknown): ParsedShopifyOrder {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid order payload" };
  }
  const order = body as Record<string, unknown>;
  const shopifyOrderId = normalizeOrderId(order.id);
  if (!shopifyOrderId) return { ok: false, error: "Invalid order id" };

  const priceSource = order.total_price !== undefined ? order.total_price : order.totalPrice;
  if (priceSource === undefined || priceSource === null) {
    return { ok: false, error: "Missing server order total" };
  }
  if (isZeroMoney(priceSource)) {
    return { ok: true, zeroValue: true, shopifyOrderId };
  }
  const orderAmount = parseServerMoney(priceSource);
  if (orderAmount == null) return { ok: false, error: "Invalid server order total" };

  const discountCodes: string[] = [];
  if (Array.isArray(order.discount_codes)) {
    for (const entry of order.discount_codes) {
      if (typeof entry === "string") {
        const code = normalizeDiscountCode(entry);
        if (code) discountCodes.push(code);
        continue;
      }
      if (entry && typeof entry === "object" && "code" in entry) {
        const code = normalizeDiscountCode((entry as { code: unknown }).code);
        if (code) discountCodes.push(code);
      }
    }
  }

  let refCode: string | null = null;
  const notes = order.note_attributes !== undefined ? order.note_attributes : order.customAttributes;
  if (Array.isArray(notes)) {
    for (const attr of notes) {
      if (!attr || typeof attr !== "object") continue;
      const record = attr as Record<string, unknown>;
      const name = record.name !== undefined ? record.name : record.key;
      if (name === "ref") {
        refCode = normalizeRefCode(record.value);
        break;
      }
    }
  }

  return {
    ok: true,
    zeroValue: false,
    facts: { shopifyOrderId, orderAmount, discountCodes, refCode },
  };
}

/** Admin callers may name an order id. Any client amount on the body is ignored. */
export function readAdminOrderRequest(body: unknown): { ok: true; shopifyOrderId: string } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid JSON body" };
  }
  const shopifyOrderId = normalizeOrderId((body as Record<string, unknown>).shopify_order_id);
  if (!shopifyOrderId) return { ok: false, error: "Invalid shopify_order_id" };
  return { ok: true, shopifyOrderId };
}

export function mapShopifyAdminOrder(orderId: string, node: unknown): ParsedShopifyOrder {
  if (!node || typeof node !== "object") return { ok: false, error: "Shopify order not found" };
  const record = node as Record<string, unknown>;
  const totalPriceSet = record.totalPriceSet;
  let amount: unknown;
  if (totalPriceSet && typeof totalPriceSet === "object") {
    const shopMoney = (totalPriceSet as { shopMoney?: { amount?: unknown } }).shopMoney;
    amount = shopMoney?.amount;
  }
  const discountCodes = Array.isArray(record.discountCodes)
    ? record.discountCodes.map((code) => ({ code }))
    : [];
  const noteAttributes = Array.isArray(record.customAttributes)
    ? record.customAttributes.map((attr) => {
        const recordAttr = attr as { key?: unknown; value?: unknown };
        return { name: recordAttr.key, value: recordAttr.value };
      })
    : [];
  return parseShopifyOrder({
    id: orderId,
    total_price: amount,
    discount_codes: discountCodes,
    note_attributes: noteAttributes,
  });
}

export function commissionTierForRevenue(revenue: number | null | undefined): { label: string; rate: number } {
  const amount = typeof revenue === "number" && Number.isFinite(revenue) && revenue > 0 ? revenue : 0;
  return COMMISSION_TIERS.find((tier) => amount >= tier.min) ?? COMMISSION_TIERS[COMMISSION_TIERS.length - 1];
}

/** Move a stored rate to the tier for this revenue, including a decrease. */
export function commissionRateChange(revenue: number | null | undefined, currentRate: number): {
  next: number;
  direction: "up" | "down" | "same";
  label: string;
} {
  const tier = commissionTierForRevenue(revenue);
  if (!Number.isFinite(currentRate) || tier.rate === currentRate) {
    return { next: tier.rate, direction: tier.rate === currentRate ? "same" : "down", label: tier.label };
  }
  return {
    next: tier.rate,
    direction: tier.rate > currentRate ? "up" : "down",
    label: tier.label,
  };
}

/**
 * A missing rate stays at the starter 10%. A larger stored rate is capped at
 * the tier for this affiliate's revenue. The old 100 ceiling is not used.
 */
export function resolveCommissionRate(rate: number | null | undefined, revenue?: number | null): number {
  const cap = commissionTierForRevenue(revenue).rate;
  if (rate == null) return Math.min(10, cap);
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0) {
    throw new Error("Invalid commission rate");
  }
  return Math.min(rate, cap);
}

export function computeCommissionAmount(
  orderAmount: number,
  ratePercent: number | null | undefined,
  revenue?: number | null,
): number {
  if (!Number.isFinite(orderAmount) || orderAmount <= 0 || orderAmount > MAX_ORDER_AMOUNT) {
    throw new Error("Invalid order amount");
  }
  const rate = resolveCommissionRate(ratePercent, revenue);
  const cents = Math.round(orderAmount * 100);
  return roundMoney(Math.round((cents * rate) / 100) / 100);
}

function listRecords(results: unknown): AffiliateRecord[] {
  if (Array.isArray(results)) return results as AffiliateRecord[];
  if (results && typeof results === "object" && Array.isArray((results as { items?: unknown[] }).items)) {
    return (results as { items: AffiliateRecord[] }).items;
  }
  return [];
}

/** Only rows that say they are approved count. More than one match is not a winner. */
export function classifyApproved(results: unknown): ApprovedMatch {
  const rows = listRecords(results).filter((row) => row?.status === "approved" && typeof row.id === "string" && row.id.length > 0);
  if (rows.length > 1) return { kind: "many", count: rows.length };
  if (rows.length === 1) return { kind: "one", affiliate: rows[0] };
  return { kind: "none" };
}

function resultCount(results: unknown): number {
  if (Array.isArray(results)) return results.length;
  if (results && typeof results === "object" && Array.isArray((results as { items?: unknown[] }).items)) {
    return (results as { items: unknown[] }).items.length;
  }
  return 0;
}

/** Adapt the Base44 service-role entity client. Accepts array or `{ items }` results. */
export function affiliateStoreFromEntities(entities: {
  Affiliate: {
    filter(query: Record<string, string>): Promise<unknown>;
    update(id: string, patch: Record<string, number>): Promise<unknown>;
  };
  AffiliateOrder: {
    filter(query: Record<string, string>): Promise<unknown>;
    create(row: AffiliateOrderWrite): Promise<unknown>;
  };
}): AffiliateStore {
  return {
    async findApprovedByDiscountCode(code) {
      return classifyApproved(await entities.Affiliate.filter({ discount_code: code, status: "approved" }));
    },
    async findApprovedByRefCode(code) {
      return classifyApproved(await entities.Affiliate.filter({ ref_code: code, status: "approved" }));
    },
    async hasOrder(shopifyOrderId) {
      return resultCount(await entities.AffiliateOrder.filter({ shopify_order_id: shopifyOrderId })) > 0;
    },
    async createOrder(row) {
      await entities.AffiliateOrder.create(row);
    },
    async updateAffiliate(id, patch) {
      await entities.Affiliate.update(id, patch);
    },
  };
}

export async function recordVerifiedAffiliateOrder(
  store: AffiliateStore,
  facts: ServerOrderFacts,
): Promise<RecordResult> {
  const shopifyOrderId = normalizeOrderId(facts.shopifyOrderId);
  if (!shopifyOrderId) throw new Error("Invalid order id");
  const orderAmount = parseServerMoney(facts.orderAmount.toFixed(2));
  if (orderAmount == null) throw new Error("Invalid order amount");
  if (await store.hasOrder(shopifyOrderId)) {
    return { status: "skipped", reason: "duplicate_order" };
  }

  let affiliate: AffiliateRecord | null = null;
  let matchedCode: string | null = null;
  for (const code of facts.discountCodes) {
    const normalized = normalizeDiscountCode(code);
    if (!normalized) continue;
    const found = await store.findApprovedByDiscountCode(normalized);
    if (found.kind === "many") {
      console.error(`affiliate attribution refused: ${found.count} approved rows share discount_code ${normalized}`);
      return { status: "skipped", reason: "ambiguous_code" };
    }
    if (found.kind === "one") {
      affiliate = found.affiliate;
      matchedCode = normalized;
      break;
    }
  }

  const refCode = facts.refCode ? normalizeRefCode(facts.refCode) : null;
  if (!affiliate && refCode) {
    const found = await store.findApprovedByRefCode(refCode);
    if (found.kind === "many") {
      console.error(`affiliate attribution refused: ${found.count} approved rows share ref_code ${refCode}`);
      return { status: "skipped", reason: "ambiguous_code" };
    }
    if (found.kind === "one") affiliate = found.affiliate;
  }
  if (!affiliate?.id || affiliate.status !== "approved") return { status: "skipped", reason: "no_affiliate" };

  const affiliateEmail = typeof affiliate.email === "string" ? affiliate.email.trim() : "";
  if (!isSafeEmail(affiliateEmail)) throw new Error("Affiliate email missing");

  let attribution: AffiliateOrderWrite["attribution"] = matchedCode ? "discount_code" : "referral_link";
  if (matchedCode && refCode && normalizeRefCode(affiliate.ref_code) === refCode) {
    attribution = "both";
  }

  const commissionAmount = computeCommissionAmount(orderAmount, affiliate.commission_rate, affiliate.revenue_generated);
  const storedDiscount = matchedCode || (affiliate.discount_code ? normalizeDiscountCode(affiliate.discount_code) || "" : "");
  const row: AffiliateOrderWrite = {
    affiliate_id: String(affiliate.id),
    affiliate_email: affiliateEmail,
    ref_code: refCode || "",
    discount_code: storedDiscount,
    shopify_order_id: shopifyOrderId,
    order_amount: orderAmount,
    commission_amount: commissionAmount,
    attribution,
    paid: false,
  };

  await store.createOrder(row);
  await store.updateAffiliate(affiliate.id, {
    sales_count: (affiliate.sales_count ?? 0) + 1,
    revenue_generated: roundMoney((affiliate.revenue_generated ?? 0) + orderAmount),
    commission_earned: roundMoney((affiliate.commission_earned ?? 0) + commissionAmount),
  });
  return { status: "recorded", order: row };
}
