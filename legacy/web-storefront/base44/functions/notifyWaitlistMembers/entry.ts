import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { AUTOMATION_SECRET_ENV, AUTOMATION_SECRET_HEADER, requireAdminOrAutomation } from '../../shared/callerAuth.ts';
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
    const parsed = parseFunctionInput("notifyWaitlistMembers", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { drop_id, drop_title, drop_collection_key, shop_url } = parsed.data;

    if (!drop_id || !drop_title || !drop_collection_key) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Find all waitlist signups for this collection
    const waitlistSignups = await base44.asServiceRole.entities.WaitlistSignup.list();
    const relevantSignups = waitlistSignups.filter(signup =>
      signup.collections && signup.collections.includes(drop_collection_key)
    );

    if (relevantSignups.length === 0) {
      return Response.json({ notified: 0, message: 'No waitlist members found for this collection' });
    }

    // Send emails to each waitlist member
    const emailPromises = relevantSignups.map(signup =>
      base44.asServiceRole.integrations.Core.SendEmail({
        to: signup.email,
        subject: `🎨 ${drop_title} is Now Live!`,
        body: `
Your ${drop_collection_key} waitlist notification is here!

${drop_title} is now available exclusively for OTF members.

Shop Now: ${shop_url || 'https://shoponlythefinest.myshopify.com'}

Limited quantities. Don't miss out.

Only The Finest Team
        `.trim()
      })
    );

    await Promise.all(emailPromises);

    base44.analytics.track({
      eventName: 'waitlist_notifications_sent',
      properties: { 
        collection: drop_collection_key, 
        drop_id, 
        recipients: relevantSignups.length 
      }
    });

    return Response.json({ 
      notified: relevantSignups.length,
      message: `Notifications sent to ${relevantSignups.length} members`
    });
  } catch (error) {
    console.error('Waitlist notification error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});