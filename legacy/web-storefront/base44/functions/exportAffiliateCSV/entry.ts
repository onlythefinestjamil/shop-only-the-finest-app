import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { requireAdmin } from '../../shared/callerAuth.ts';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if ("response" in gate) return gate.response;

    const affiliates = await base44.asServiceRole.entities.Affiliate.filter({ status: "approved" });

    const headers = ["Name", "Email", "Instagram", "Ref Code", "Discount Code", "Clicks", "Sales", "Revenue", "Commission Earned", "Commission Paid", "Commission Owed"];
    const rows = affiliates.map(a => [
      a.full_name,
      a.email,
      a.instagram || "",
      a.ref_code || "",
      a.discount_code || "",
      a.clicks || 0,
      a.sales_count || 0,
      (a.revenue_generated || 0).toFixed(2),
      (a.commission_earned || 0).toFixed(2),
      (a.commission_paid || 0).toFixed(2),
      ((a.commission_earned || 0) - (a.commission_paid || 0)).toFixed(2),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(",")).join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename=otf-affiliates-${Date.now()}.csv`,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});