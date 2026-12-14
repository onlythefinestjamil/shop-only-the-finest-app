import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { affiliateApplicationFromBody } from '../../shared/affiliateIdentity.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

// Public apply form. Status is always pending and the rate is always 10.
// Not deployed. Anonymous entity create stays possible until row rules are applied.
Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    let body = await req.json().catch(() => null);
    const parsed = parseFunctionInput("submitAffiliateApplication", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const application = affiliateApplicationFromBody(body);
    if (!application.ok) return Response.json({ error: application.error }, { status: 400 });

    const base44 = createClientFromRequest(req);
    const created = await base44.asServiceRole.entities.Affiliate.create(application.row);
    return Response.json({ id: created?.id || null, status: 'pending' });
  } catch (error) {
    console.error('submitAffiliateApplication error:', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: 'Could not save the application.' }, { status: 500 });
  }
});
