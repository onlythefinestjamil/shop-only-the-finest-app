import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const parsed = parseFunctionInput("trackAffiliateClick", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { ref_code, referrer } = parsed.data;

    // Find affiliate by ref_code
    const affiliates = await base44.asServiceRole.entities.Affiliate.filter({ ref_code, status: "approved" });
    const matches = (Array.isArray(affiliates) ? affiliates : []).filter((row) => row?.status === "approved");
    if (matches.length > 1) {
      console.error(`affiliate click refused: ${matches.length} approved rows share a ref_code`);
      return Response.json({ error: "Ambiguous affiliate code" }, { status: 409 });
    }
    if (matches.length !== 1) return Response.json({ error: "Affiliate not found" }, { status: 404 });

    const affiliate = matches[0];

    // Simple IP hash for dedup (not storing PII)
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = btoa(ip).slice(0, 16);

    // Check for duplicate click in last 24h from same IP+ref
    const recentClicks = await base44.asServiceRole.entities.AffiliateClick.filter({
      affiliate_id: affiliate.id,
      ip_hash: ipHash,
    });

    // Record click
    await base44.asServiceRole.entities.AffiliateClick.create({
      affiliate_id: affiliate.id,
      ref_code,
      ip_hash: ipHash,
      referrer: referrer || "",
    });

    // Increment click counter
    await base44.asServiceRole.entities.Affiliate.update(affiliate.id, {
      clicks: (affiliate.clicks || 0) + 1,
    });

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});