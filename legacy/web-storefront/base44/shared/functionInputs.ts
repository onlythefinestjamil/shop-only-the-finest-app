/**
 * Zod parsers for Base44 function inputs. Unknown keys, including a client
 * role, price, or order amount, are dropped. Not a substitute for Shopify
 * or Stripe being the source of a charged amount.
 */
import { z } from "zod";

const email = z.string().trim().email().max(254);
const handle = z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,120}$/);
const variantId = z.string().trim().regex(/^(gid:\/\/shopify\/ProductVariant\/)?[1-9]\d{0,19}$/);
const line = z.object({
  variantId,
  quantity: z.coerce.number().int().min(1).max(99),
}).strip();

export const functionSchemas = {
  recordVisit: z.object({
    page: z.string().trim().max(200).regex(/^\/[A-Za-z0-9/_?=&%.+-]*$/).optional().default("/"),
  }).strip(),
  trackAffiliateClick: z.object({
    ref_code: z.string().trim().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
    referrer: z.string().trim().max(300).optional().default(""),
  }).strip(),
  getShopifyProducts: z.object({
    query: z.string().trim().max(80).optional().default(""),
    first: z.coerce.number().int().min(1).max(250).optional().default(250),
    after: z.string().trim().max(200).nullable().optional(),
  }).strip(),
  getShopifyProductByHandle: z.object({ handle }).strip(),
  getShopifyCollections: z.object({
    first: z.coerce.number().int().min(1).max(50).optional().default(50),
  }).strip(),
  getShopifyCollectionByHandle: z.object({
    handle,
    first: z.coerce.number().int().min(1).max(100).optional().default(50),
  }).strip(),
  getRelatedProducts: z.object({
    collectionHandle: handle.nullable().optional(),
    currentProductId: z.string().trim().max(120).optional(),
    tags: z.array(z.string().trim().max(40)).max(12).optional().default([]),
    limit: z.coerce.number().int().min(1).max(12).optional().default(6),
  }).strip(),
  getShopifySalesAnalytics: z.object({
    days: z.coerce.number().int().min(7).max(365).optional().default(90),
  }).strip(),
  estimateOrderCost: z.object({
    lineItems: z.array(line).min(1).max(50),
  }).strip(),
  createCheckout: z.object({
    lineItems: z.array(line).min(1).max(50),
    email: email.optional(),
    shippingAddress: z.unknown().optional(),
  }).strip(),
  captureCheckoutSession: z.object({
    email,
    name: z.string().trim().max(200).optional(),
    status: z.enum(["completed"]).optional(),
    lineItems: z.array(z.object({
      variantId: variantId.optional(),
      quantity: z.coerce.number().int().min(1).max(99).optional(),
      title: z.string().trim().max(160).optional(),
    }).strip()).max(50).optional(),
    cartTotal: z.unknown().optional(),
  }).strip(),
  barcodeLookup: z.object({ barcode: z.string().regex(/^\d{8,14}$/) }).strip(),
  usdaFoodSearch: z.object({ q: z.string().trim().min(1).max(80) }).strip(),
  usdaFoodDetails: z.object({ id: z.string().regex(/^\d{1,10}$/) }).strip(),
  getSizingRecommendation: z.object({
    fit: z.enum(["slim", "relaxed"]),
    height: z.coerce.number().min(120).max(230),
    weight: z.coerce.number().min(35).max(250),
    productTitle: z.string().trim().min(1).max(160),
    productDescription: z.string().trim().max(500).optional().default(""),
  }).strip(),
  generateDesignFromPrompt: z.object({
    prompt: z.string().trim().min(1).max(500),
    garment_type: z.string().trim().min(1).max(40),
  }).strip(),
  generateDesignImage: z.object({
    design_concept: z.string().trim().min(1).max(2000),
    garment_type: z.string().trim().min(1).max(40),
    colors: z.array(z.string().trim().max(20)).max(8).optional(),
  }).strip(),
  getOrderTracking: z.object({
    email: email.optional(),
    orderNumber: z.string().trim().max(40).optional(),
  }).strip(),
  deleteAccount: z.object({ confirm: z.literal("DELETE") }).strip(),
  createStripeCheckout: z.object({
    tier: z.string().trim().min(1).max(40),
    email: email.optional(),
    name: z.string().trim().max(120).optional(),
  }).strip(),
  membershipAccount: z.object({
    action: z.enum(["status", "join", "confirm"]).optional().default("status"),
    email: email.optional(),
    name: z.string().trim().max(120).optional(),
    sessionId: z.string().trim().max(120).optional(),
    tier: z.string().trim().max(40).optional(),
  }).strip(),
  syncMemberTierToShopify: z.object({
    action: z.string().trim().max(40).optional(),
    memberId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,80}$/).optional(),
  }).strip(),
  welcomeNewMember: z.object({
    email,
    name: z.string().trim().max(120).optional(),
    tier: z.string().trim().min(1).max(40),
  }).strip(),
  notifyDropSubscribers: z.object({
    event: z.object({ type: z.string().trim().max(40) }).strip().optional(),
    data: z.object({
      title: z.string().trim().max(160).optional(),
      shop_url: z.string().trim().max(300).optional(),
      tier_access: z.string().trim().max(40).optional(),
      price: z.string().trim().max(40).optional(),
    }).strip().optional(),
  }).strip(),
  notifyWaitlistMembers: z.object({
    drop_id: z.string().trim().max(80).optional(),
    drop_title: z.string().trim().max(160).optional(),
    drop_collection_key: z.string().trim().max(80).optional(),
    shop_url: z.string().trim().max(300).optional(),
  }).strip(),
  verifyCheckoutReturn: z.object({
    checkout_token: z.string().trim().max(200).optional(),
    order_reference: z.string().trim().max(40).optional(),
    email: z.union([z.literal(""), email]).optional(),
    cart_fingerprint: z.string().trim().max(128).optional(),
  }).strip(),
  submitDesign: z.object({
    record: z.enum(["draft", "submission"]),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional(),
    designer_name: z.string().trim().max(120).optional(),
    design_type: z.string().trim().max(40).optional(),
    image_url: z.string().trim().max(500).optional(),
    garment_type: z.string().trim().max(40).optional(),
    colors: z.unknown().optional(),
    ai_prompt: z.string().trim().max(2000).optional(),
    color: z.string().trim().max(40).optional(),
    custom_text: z.string().trim().max(80).optional(),
    placement: z.string().trim().max(40).optional(),
    design_scale: z.string().trim().max(40).optional(),
  }).strip(),
  approveAffiliate: z.object({
    id: z.string().trim().min(1).max(80),
    slug: z.string().trim().max(64),
  }).strip(),
  updateAffiliateSlug: z.object({
    id: z.string().trim().min(1).max(80),
    slug: z.string().trim().max(64),
  }).strip(),
  submitAffiliateApplication: z.object({
    full_name: z.string().trim().min(2).max(120),
    email,
    instagram: z.string().trim().min(2).max(80),
    tiktok: z.string().trim().max(80).optional(),
    reach: z.enum(["under_5k", "5k_25k", "25k_100k", "100k_plus"]).optional(),
    why_otf: z.string().trim().max(2000).optional(),
  }).strip(),
} as const;

export type FunctionInputName = keyof typeof functionSchemas;

export function parseFunctionInput(name: FunctionInputName, body: unknown):
  | { ok: true; data: z.infer<(typeof functionSchemas)[FunctionInputName]> }
  | { ok: false; error: string } {
  const parsed = functionSchemas[name].safeParse(body ?? {});
  if (!parsed.success) return { ok: false, error: "Invalid request" };
  return { ok: true, data: parsed.data };
}

/** Tags that can be quoted inside a Shopify product search string. */
export function safeSearchTags(tags: string[] | null | undefined): string[] {
  const out: string[] = [];
  for (const tag of tags || []) {
    const clean = String(tag || "").trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9 _.'&-]{0,40}$/.test(clean)) continue;
    out.push(clean);
    if (out.length === 2) break;
  }
  return out;
}
