import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { requireSignedIn } from '../../shared/callerAuth.ts';
import { designRecordFromSession, sessionEmailOrNull } from '../../shared/designerIdentity.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

// Signed-in designers only. designer_email on the body is ignored.
// Not deployed.
Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireSignedIn(base44);
    if ('response' in gate) return gate.response;

    const email = sessionEmailOrNull(gate.user.email);
    if (!email) {
      return Response.json({ error: 'Signed-in account has no usable email.' }, { status: 400 });
    }

    let body = await req.json().catch(() => ({}));
    const parsed = parseFunctionInput("submitDesign", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const kind = body?.record === 'draft' || body?.record === 'submission' ? body.record : null;
    if (!kind) return Response.json({ error: 'Unknown design record.' }, { status: 400 });

    const row = designRecordFromSession(kind, body || {}, email);
    if (!row.title || typeof row.title !== 'string') {
      return Response.json({ error: 'Title is required.' }, { status: 400 });
    }

    const entity = kind === 'draft'
      ? base44.asServiceRole.entities.DesignDraft
      : base44.asServiceRole.entities.DesignSubmission;
    const created = await entity.create(row);
    return Response.json({ id: created?.id || null, designer_email: email });
  } catch (error) {
    console.error('submitDesign error:', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: 'Could not save the design.' }, { status: 500 });
  }
});
