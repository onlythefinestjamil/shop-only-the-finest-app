/**
 * monthlyAffiliateEmailSummary
 *
 * Scheduled function — runs on the 1st of each month at 3am UTC (7am EST)
 * Sends each approved ambassador an email summarizing their clicks and earnings for the previous month.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { AUTOMATION_SECRET_ENV, AUTOMATION_SECRET_HEADER, requireAdminOrAutomation } from '../../shared/callerAuth.ts';

function getLastMonthRange() {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const firstDay = new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
  return { firstDay, lastDay, monthName: firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) };
}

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

    const { firstDay, lastDay, monthName } = getLastMonthRange();
    const affiliates = await base44.asServiceRole.entities.Affiliate.filter({ status: "approved" });

    let emailsSent = 0;

    for (const affiliate of affiliates) {
      // Get clicks for last month
      const clicks = await base44.asServiceRole.entities.AffiliateClick.filter({
        affiliate_id: affiliate.id,
      });
      const monthlyClicks = clicks.filter(c => {
        const d = new Date(c.created_date);
        return d >= firstDay && d <= lastDay;
      }).length;

      // Get orders/commission for last month
      const orders = await base44.asServiceRole.entities.AffiliateOrder.filter({
        affiliate_id: affiliate.id,
      });
      const monthlyOrders = orders.filter(o => {
        const d = new Date(o.created_date);
        return d >= firstDay && d <= lastDay;
      });

      const monthlyRevenue = monthlyOrders.reduce((sum, o) => sum + (o.order_amount || 0), 0);
      const monthlyCommission = monthlyOrders.reduce((sum, o) => sum + (o.commission_amount || 0), 0);
      const monthlySales = monthlyOrders.length;

      // Only send if there was activity
      if (monthlyClicks > 0 || monthlySales > 0) {
        const emailBody = `Hi ${affiliate.full_name},

Here's your OTF affiliate summary for ${monthName}:

📊 ACTIVITY
• Clicks: ${monthlyClicks}
• Orders Driven: ${monthlySales}
• Revenue Generated: $${monthlyRevenue.toFixed(2)}
• Commission Earned: $${monthlyCommission.toFixed(2)}

💰 YOUR CURRENT STATS
• Total All-Time Revenue: $${(affiliate.revenue_generated || 0).toFixed(2)}
• Total All-Time Commission: $${(affiliate.commission_earned || 0).toFixed(2)}
• Current Rate: ${affiliate.commission_rate || 10}%

Keep sharing your link and discount code—the more sales you drive, the higher your commission rate climbs!

— Only The Finest Team`;

        await base44.asServiceRole.integrations.Core.SendEmail({
          to: affiliate.email,
          subject: `${monthName} Affiliate Summary — ${monthlyClicks} clicks, ${monthlySales} sales`,
          body: emailBody,
        });

        emailsSent++;
        console.log(`Sent monthly summary to ${affiliate.full_name}: ${monthlyClicks} clicks, $${monthlyCommission.toFixed(2)} commission`);
      }
    }

    return Response.json({
      success: true,
      period: monthName,
      affiliates_checked: affiliates.length,
      emails_sent: emailsSent,
    });
  } catch (error) {
    console.error(error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});