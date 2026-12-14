import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { AUTOMATION_SECRET_ENV, AUTOMATION_SECRET_HEADER, requireAdminOrAutomation } from '../../shared/callerAuth.ts';
import { canonicalTierId, tierLabel, tierRank } from '../../shared/membershipTiers.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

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

    const parsed = parseFunctionInput("notifyDropSubscribers", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { event, data } = parsed.data;

    // Only process new drop creations
    if (event?.type !== 'create') {
      return Response.json({ skipped: true });
    }

    const drop = data;
    if (!drop?.title || !drop?.shop_url) {
      return Response.json({ skipped: true, reason: 'Missing drop data' });
    }

    // Fetch all subscribers who want drop notifications
    const subscribers = await base44.asServiceRole.entities.MemberSubscriber.filter({ notify_drops: true });

    const minRank = drop.tier_access === 'all' ? 0 : tierRank(drop.tier_access);

    const eligible = drop.tier_access === 'all'
      ? subscribers
      : subscribers.filter(s => tierRank(s.tier) >= minRank);

    if (eligible.length === 0) {
      return Response.json({ sent: 0, message: 'No eligible subscribers' });
    }

    const audienceLabel = drop.tier_access === 'all' ? 'Members' : tierLabel(canonicalTierId(drop.tier_access));

    let sent = 0;
    for (const subscriber of eligible) {
      const name = subscriber.name || 'Member';
      const emailBody = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Space Grotesk',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;padding:40px 20px;">
    <tr>
      <td style="text-align:center;padding-bottom:32px;">
        <div style="display:inline-block;border:1px solid #c9a84c;padding:10px 18px;">
          <span style="font-family:Georgia,serif;color:#c9a84c;font-weight:bold;font-size:14px;letter-spacing:0.15em;">OTF</span>
        </div>
      </td>
    </tr>
    <tr>
      <td style="text-align:center;padding-bottom:8px;">
        <p style="color:#c9a84c;font-size:10px;letter-spacing:0.4em;text-transform:uppercase;margin:0;">New Drop · ${audienceLabel}</p>
      </td>
    </tr>
    <tr>
      <td style="text-align:center;padding-bottom:32px;">
        <h1 style="font-family:Georgia,serif;color:#f5f5f5;font-size:36px;font-weight:300;margin:0 0 8px 0;">${drop.title}</h1>
        ${drop.subtitle ? `<p style="color:#888;font-size:13px;margin:0;">${drop.subtitle}</p>` : ''}
      </td>
    </tr>
    ${drop.image_url ? `
    <tr>
      <td style="padding-bottom:32px;">
        <img src="${drop.image_url}" alt="${drop.title}" style="width:100%;display:block;filter:grayscale(20%);" />
      </td>
    </tr>` : ''}
    ${drop.description ? `
    <tr>
      <td style="padding-bottom:32px;">
        <p style="color:#aaa;font-size:14px;line-height:1.7;margin:0;text-align:center;">${drop.description}</p>
      </td>
    </tr>` : ''}
    ${drop.price ? `
    <tr>
      <td style="text-align:center;padding-bottom:24px;">
        <p style="color:#c9a84c;font-size:22px;font-family:Georgia,serif;margin:0;">${drop.price}</p>
      </td>
    </tr>` : ''}
    <tr>
      <td style="text-align:center;padding-bottom:40px;">
        <a href="${drop.shop_url}" style="display:inline-block;background:#c9a84c;color:#0a0a0a;font-size:11px;letter-spacing:0.25em;text-transform:uppercase;font-weight:700;padding:16px 40px;text-decoration:none;">
          Shop The Drop
        </a>
      </td>
    </tr>
    <tr>
      <td style="text-align:center;border-top:1px solid #1a1a1a;padding-top:24px;">
        <p style="color:#444;font-size:11px;margin:0;">You're receiving this as an OTF ${name}. Only The Finest · shoponlythefinest.com</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

      await base44.asServiceRole.integrations.Core.SendEmail({
        to: subscriber.email,
        subject: `🔥 New Drop: ${drop.title} — Only The Finest`,
        body: emailBody,
      });
      sent++;
    }

    // Mark drop as notified
    await base44.asServiceRole.entities.LuxuryDrop.update(drop.id, { notify_sent: true });

    return Response.json({ sent, total_subscribers: subscribers.length, eligible: eligible.length });
  } catch (error) {
    console.error('notifyDropSubscribers error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});