/**
 * Affiliate applications and code assignment.
 * Body fields are not trusted: status and commission_rate are forced,
 * and a slug is stored only after a server-side uniqueness check.
 */
import { isSafeEmail } from "./webhookSecurity.ts";
import { normalizeDiscountCode, normalizeRefCode } from "./affiliateOrderSecurity.ts";

const REACH = new Set(["under_5k", "5k_25k", "25k_100k", "100k_plus"]);

export interface AffiliateCodeRow {
  id?: string;
  ref_code?: unknown;
  discount_code?: unknown;
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000\r\n]/g, " ").trim().slice(0, max);
}

/** Shopify-style code. Digits in the slug are dropped before the prefix is cut. */
export function discountCodeForRef(refCode: string, rate = 10): string {
  const slug = refCode.replace(/[0-9]/g, "").toUpperCase().slice(0, 8);
  return `OTF-${slug}${rate}`;
}

export function affiliateSlug(value: unknown): string | null {
  const code = normalizeRefCode(value);
  if (!code || code.length < 2) return null;
  return code;
}

/**
 * Pending application at the starter rate. status, commission_rate, codes,
 * and sales totals on the body are ignored.
 */
export function affiliateApplicationFromBody(body: unknown):
  | { ok: true; row: Record<string, string | number> }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid application" };
  }
  const input = body as Record<string, unknown>;
  const fullName = cleanText(input.full_name, 120);
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const instagram = cleanText(input.instagram, 80);
  if (fullName.length < 2) return { ok: false, error: "Name is required" };
  if (!isSafeEmail(email)) return { ok: false, error: "Email is required" };
  if (instagram.length < 2) return { ok: false, error: "Instagram is required" };

  const row: Record<string, string | number> = {
    full_name: fullName,
    email,
    instagram,
    status: "pending",
    commission_rate: 10,
    clicks: 0,
    sales_count: 0,
    revenue_generated: 0,
    commission_earned: 0,
    commission_paid: 0,
  };
  const tiktok = cleanText(input.tiktok, 80);
  const why = cleanText(input.why_otf, 2000);
  if (tiktok) row.tiktok = tiktok;
  if (typeof input.reach === "string" && REACH.has(input.reach)) row.reach = input.reach;
  if (why) row.why_otf = why;
  return { ok: true, row };
}

export function rowsFromFilter(results: unknown): AffiliateCodeRow[] {
  if (Array.isArray(results)) return results as AffiliateCodeRow[];
  if (results && typeof results === "object" && Array.isArray((results as { items?: unknown[] }).items)) {
    return (results as { items: AffiliateCodeRow[] }).items;
  }
  return [];
}

/** Another row already owns this slug or discount code. */
export function affiliateCodeConflict(
  rows: AffiliateCodeRow[],
  refCode: string,
  discountCode: string,
  exceptId?: string,
): "ref_code" | "discount_code" | null {
  for (const row of rows) {
    if (!row || (exceptId && row.id === exceptId)) continue;
    if (normalizeRefCode(row.ref_code) === refCode) return "ref_code";
    if (normalizeDiscountCode(row.discount_code) === discountCode) return "discount_code";
  }
  return null;
}
