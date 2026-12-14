import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';
import { membershipTiers, stripeRequest, resolveStripeMembership } from '../../shared/membershipLifecycle.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

export default async function(req) {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const client = createClientFromRequest(req);
    if (!(await client.auth.isAuthenticated())) return Response.json({ error: 'Please sign in before purchasing membership.' }, { status: 401 });
    const user = await client.auth.me();
    const parsed = parseFunctionInput("createStripeCheckout", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { tier, email } = parsed.data;
    const selected = membershipTiers[tier];
    if (!selected?.priceSecret) return Response.json({ error: 'Select a valid paid membership tier.' }, { status: 400 });
    if (email && String(email).toLowerCase() !== user.email.toLowerCase()) return Response.json({ error: 'Use the email address of your signed-in account.' }, { status: 403 });
    const priceId = secrets.get(selected.priceSecret);
    if (!priceId?.startsWith('price_')) return Response.json({ error: 'The selected membership price is not configured.' }, { status: 503 });
    const price = await stripeRequest(`prices/${encodeURIComponent(priceId)}`);
    if (!price.active || !price.recurring) return Response.json({ error: 'The selected membership subscription price is unavailable.' }, { status: 503 });
    const allowedOrigins = ['https://shoponlythefinest.base44.app', 'https://shoponlythefinest.com'];
    const origin = req.headers.get('origin');
    const base = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
    const current = await resolveStripeMembership(user.email.toLowerCase(), user.id);
    if (current.membership_status === 'active') {
      if (current.tier === tier) return Response.json({ error: 'This membership is already active.' }, { status: 409 });
      // Change the existing subscription through Stripe's payment-confirming portal, not a second subscription.
      const portal = await stripeRequest('billing_portal/sessions', {
        customer: current.stripe_customer_id, return_url: `${base}/inner-circle`,
        'flow_data[type]': 'subscription_update_confirm',
        'flow_data[subscription_update_confirm][subscription]': current.stripe_subscription_id,
        'flow_data[subscription_update_confirm][items][0][id]': current.subscription_item_id,
        'flow_data[subscription_update_confirm][items][0][price]': priceId,
        'flow_data[subscription_update_confirm][items][0][quantity]': '1',
        'flow_data[after_completion][type]': 'redirect',
        'flow_data[after_completion][redirect][return_url]': `${base}/inner-circle`,
      });
      return Response.json({ url: portal.url });
    }
    const session = await stripeRequest('checkout/sessions', {
      mode: 'subscription', client_reference_id: user.id,
      ...(current.stripe_customer_id ? { customer: current.stripe_customer_id } : { customer_email: user.email }),
      'line_items[0][price]': priceId, 'line_items[0][quantity]': '1',
      success_url: `${base}/membership?session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${base}/membership`,
      'metadata[base44_user_id]': user.id, 'metadata[tier]': tier,
      'subscription_data[metadata][base44_user_id]': user.id, 'subscription_data[metadata][tier]': tier,
    });
    return Response.json({ url: session.url });
  } catch (error) {
    return Response.json({ error: error.message || 'Unable to open membership payment.' }, { status: error.status || 500 });
  }
}