import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { requireAdmin } from '../../shared/callerAuth.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';
import {
  affiliateCodeConflict,
  affiliateSlug,
  discountCodeForRef,
  rowsFromFilter,
} from '../../shared/affiliateIdentity.ts';

// Admin approval assigns the slug and discount code after a uniqueness check.
// Body status and commission_rate are ignored. Not deployed.
Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if ('response' in gate) return gate.response;

    let body = await req.json().catch(() => null);
    const parsed = parseFunctionInput("approveAffiliate", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const id = body && typeof body === 'object' ? body.id : null;
    if (typeof id !== 'string' || !id.trim()) {
      return Response.json({ error: 'Affiliate id is required' }, { status: 400 });
    }

    const slug = affiliateSlug(body?.slug);
    if (!slug) return Response.json({ error: 'Slug must be at least 2 letters, numbers, or hyphens' }, { status: 400 });
    const discountCode = discountCodeForRef(slug, 10);

    const affiliate = await base44.asServiceRole.entities.Affiliate.get(id.trim());
    if (!affiliate?.id) return Response.json({ error: 'Affiliate not found' }, { status: 404 });

    const [bySlug, byCode] = await Promise.all([
      base44.asServiceRole.entities.Affiliate.filter({ ref_code: slug }),
      base44.asServiceRole.entities.Affiliate.filter({ discount_code: discountCode }),
    ]);
    const conflict = affiliateCodeConflict(
      [...rowsFromFilter(bySlug), ...rowsFromFilter(byCode)],
      slug,
      discountCode,
      affiliate.id,
    );
    if (conflict === 'ref_code') {
      return Response.json({ error: 'That ambassador name is already taken.' }, { status: 409 });
    }
    if (conflict === 'discount_code') {
      return Response.json({ error: 'That discount code is already taken.' }, { status: 409 });
    }

    await base44.asServiceRole.entities.Affiliate.update(affiliate.id, {
      status: 'approved',
      ref_code: slug,
      discount_code: discountCode,
      commission_rate: 10,
    });
    return Response.json({ id: affiliate.id, ref_code: slug, discount_code: discountCode, status: 'approved' });
  } catch (error) {
    console.error('approveAffiliate error:', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: 'Could not approve the ambassador.' }, { status: 500 });
  }
});
