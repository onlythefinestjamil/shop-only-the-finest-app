/**
 * updateAffiliateCommissionRates
 *
 * Scheduled function — run daily or weekly.
 * Sets affiliate commission rates to the revenue tier, including a decrease:
 *
 *   $0    – $499   → 10%  (Starter)
 *   $500  – $1,999 → 13%  (Rising)
 *   $2,000– $4,999 → 16%  (Power)
 *   $5,000+        → 20%  (Elite)
 *
 * Also fires a notification email when an affiliate moves up a tier.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { AUTOMATION_SECRET_ENV, AUTOMATION_SECRET_HEADER, requireAdminOrAutomation } from '../../shared/callerAuth.ts';
import { commissionRateChange } from '../../shared/affiliateOrderSecurity.ts';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdminOrAutomation(
      base44,
      req.headers.get(AUTOMATION_SECRET_HEADER),
      Deno.env.get(AUTOMATION_SECRET_ENV),
    );
    if ("response" in gate) return gate.response;

    const affiliates = await base44.asServiceRole.entities.Affiliate.filter({ status: "approved" });

    let upgraded = 0;
    let lowered = 0;
    const updates = [];

    for (const affiliate of affiliates) {
      const revenue = affiliate.revenue_generated || 0;
      const currentRate = affiliate.commission_rate || 10;
      const change = commissionRateChange(revenue, currentRate);
      if (change.direction === "same") continue;

      updates.push(
        base44.asServiceRole.entities.Affiliate.update(affiliate.id, {
          commission_rate: change.next,
        })
      );

      if (change.direction === "up") {
        updates.push(
          base44.asServiceRole.integrations.Core.SendEmail({
            to: affiliate.email,
            subject: `🎉 You've been upgraded to ${change.label} tier — ${change.next}% commission!`,
            body: `Hi ${affiliate.full_name},\n\nGreat news! Based on your performance, your OTF commission rate has been upgraded from ${currentRate}% to ${change.next}% (${change.label} tier).\n\nYou've generated $${revenue.toFixed(2)} in revenue — keep it up!\n\nYour new rate applies to all future sales immediately.\n\n— Only The Finest Team`,
          })
        );
        console.log(`Upgraded affiliate ${affiliate.id}: ${currentRate}% → ${change.next}% (${change.label})`);
        upgraded++;
      } else {
        console.log(`Lowered affiliate ${affiliate.id}: ${currentRate}% → ${change.next}% (${change.label})`);
        lowered++;
      }
    }

    await Promise.all(updates);

    return Response.json({
      success: true,
      affiliates_checked: affiliates.length,
      upgraded,
      lowered,
    });
  } catch (error) {
    console.error(error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});