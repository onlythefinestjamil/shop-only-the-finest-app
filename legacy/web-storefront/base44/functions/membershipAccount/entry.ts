import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { findMember, resolveStripeMembership, saveVerifiedMembership, synchronizeVerifiedMembership, publicMembership, stripeRequest } from '../../shared/membershipLifecycle.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

export default async function(req) {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const client = createClientFromRequest(req);
    if (!(await client.auth.isAuthenticated())) return Response.json({ error: 'Please sign in to manage your membership.' }, { status: 401 });
    const user = await client.auth.me();
    if (!user?.email || !user.id) return Response.json({ error: 'An authenticated account email is required.' }, { status: 401 });
    let body = await req.json();
    const parsed = parseFunctionInput("membershipAccount", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const action = body.action || 'status';
    if (!['status', 'join', 'confirm'].includes(action)) return Response.json({ error: 'Invalid membership action.' }, { status: 400 });
    if (body.email && String(body.email).toLowerCase() !== user.email.toLowerCase()) return Response.json({ error: 'Use the email address of your signed-in account.' }, { status: 403 });
    if (body.tier) return Response.json({ error: 'Membership eligibility is determined by the server, not a submitted tier.' }, { status: 400 });
    const existing = await findMember(client, user);
    if (action === 'status' && !existing) return Response.json({ member: null });
    if (action === 'confirm') {
      if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(body.sessionId || '')) return Response.json({ error: 'A valid payment session is required.' }, { status: 400 });
      const session = await stripeRequest(`checkout/sessions/${encodeURIComponent(body.sessionId)}`);
      const email = session.customer_details?.email || session.customer_email;
      if (email?.toLowerCase() !== user.email.toLowerCase() || (session.client_reference_id && session.client_reference_id !== user.id) || (session.metadata?.base44_user_id && session.metadata.base44_user_id !== user.id)) return Response.json({ error: 'This payment belongs to a different account.' }, { status: 403 });
      if (session.mode !== 'subscription' || session.status !== 'complete' || !['paid', 'no_payment_required'].includes(session.payment_status) || !session.subscription) return Response.json({ error: 'Payment is not complete. No paid membership was activated.' }, { status: 409 });
    }
    const entitlement = action === 'join' && !existing
      ? { tier: 'inner_circle', membership_status: 'free', membership_valid_until: '', stripe_customer_id: '', stripe_subscription_id: '' }
      : await resolveStripeMembership(user.email.toLowerCase(), user.id);
    let member = await saveVerifiedMembership(client, user, existing, entitlement, body.name);
    member = await synchronizeVerifiedMembership(client, member);
    return Response.json({ member: publicMembership(member) });
  } catch (error) {
    return Response.json({ error: error.message || 'Membership verification failed.' }, { status: error.status || 500 });
  }
}