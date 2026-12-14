import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets, waitUntil } from 'base44:runtime';
import { findMember, resolveStripeMembership, saveVerifiedMembership, synchronizeVerifiedMembership } from '../../shared/membershipLifecycle.ts';
import { readFunctionSecret } from '../../shared/readFunctionSecret.ts';
import { hasWebhookReceipt, normalizeIdempotencyKey, saveWebhookReceipt, verifyStripeWebhook } from '../../shared/webhookSecurity.ts';

export default async function(req: Request): Promise<Response> {
  try {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });

    const signature = req.headers.get('stripe-signature') || '';
    const rawBody = await req.text();
    const verdict = verifyStripeWebhook({
      secret: readFunctionSecret('STRIPE_WEBHOOK_SECRET'),
      rawBody,
      signatureHeader: signature,
    });
    if (!verdict.ok) {
      if (verdict.reason === 'missing_secret') return Response.json({ error: 'Webhook secret not configured' }, { status: 500 });
      if (verdict.reason === 'invalid_signature') return Response.json({ error: 'Invalid signature' }, { status: 401 });
      if (verdict.reason === 'stale_timestamp') return Response.json({ error: 'Stale signature' }, { status: 400 });
      return Response.json({ error: 'Missing Stripe signature' }, { status: 400 });
    }

    let event: { id?: unknown; type?: unknown; data?: { object?: any } };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const eventId = normalizeIdempotencyKey(event?.id);
    if (!eventId || typeof event.type !== 'string' || !event.data || typeof event.data !== 'object') {
      return Response.json({ error: 'Invalid event' }, { status: 400 });
    }

    const client = createClientFromRequest(req);
    const base44 = client.asServiceRole;
    const receipts = base44.entities.WebhookReceipt;
    if (await hasWebhookReceipt(receipts, 'stripe', eventId, null)) {
      return Response.json({ received: true, duplicate: true });
    }

    let outcome: Record<string, unknown> = { received: true, unhandled: event.type };

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userId = session.client_reference_id || session.metadata?.base44_user_id;
      if (!userId) outcome = { received: true, skipped: 'no user reference' };
      else {
        const user = await base44.entities.User.get(userId);
        if (!user?.email) outcome = { received: true, skipped: 'no user email' };
        else {
          waitUntil(syncMembershipForUser(client, user));
          outcome = { received: true };
        }
      }
    } else if (['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'].includes(event.type)) {
      const subscription = event.data.object;
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
      if (!customerId) outcome = { received: true, skipped: 'no customer' };
      else {
        const key = secrets.get('STRIPE_SECRET_KEY');
        const customerRes = await fetch(`https://api.stripe.com/v1/customers/${encodeURIComponent(customerId)}`, {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(10000),
        });
        if (!customerRes.ok) outcome = { received: true, skipped: 'customer lookup failed' };
        else {
          const customer = await customerRes.json();
          const userId = customer.metadata?.base44_user_id;
          if (!userId) outcome = { received: true, skipped: 'no user link' };
          else {
            const user = await base44.entities.User.get(userId);
            if (!user?.email) outcome = { received: true, skipped: 'no user email' };
            else {
              waitUntil(syncMembershipForUser(client, user));
              outcome = { received: true };
            }
          }
        }
      }
    }

    await saveWebhookReceipt(receipts, { provider: 'stripe', webhookId: eventId, topic: event.type });
    return Response.json(outcome);
  } catch (error) {
    console.error('stripeWebhook failed', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: 'Failed to process webhook' }, { status: 500 });
  }
}

async function syncMembershipForUser(client, user) {
  try {
    const existing = await findMember(client, user);
    const entitlement = await resolveStripeMembership(user.email.toLowerCase(), user.id);
    const member = await saveVerifiedMembership(client, user, existing, entitlement);
    await synchronizeVerifiedMembership(client, member);
  } catch (error) {
    console.error('Membership sync failed:', error.message);
  }
}