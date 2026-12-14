import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { emailsMatch, requireSignedIn } from '../../shared/callerAuth.ts';
import { clientCartTotalDecision, sanitizeAbandonedLines, subtotalFromAuthoritativePrices, variantGid } from '../../shared/orderEstimate.ts';
import { storefrontConfig } from '../../shared/shopifyEnv.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

const STOREFRONT_API_VERSION = '2024-10';
const PRICE_QUERY = `
  query VariantPrices($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        availableForSale
        price { amount currencyCode }
      }
    }
  }
`;

// Signed-in callers only. cart_total is the Shopify variant subtotal.
// A browser total that disagrees is flagged and the row is still saved. Not deployed.
Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireSignedIn(base44);
    if ("response" in gate) return gate.response;

    let body = await req.json().catch(() => ({}));
    const parsed = parseFunctionInput("captureCheckoutSession", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const email = body.email;
    if (!email) return Response.json({ error: 'Email is required' }, { status: 400 });
    if (!emailsMatch(email, gate.user.email)) {
      return Response.json({ error: 'Use the email on your signed-in account.' }, { status: 403 });
    }

    if (body.status === 'completed') {
      const pending = await base44.asServiceRole.entities.AbandonedCheckout.filter({ email, status: 'pending' });
      for (const session of pending) {
        await base44.asServiceRole.entities.AbandonedCheckout.update(session.id, { status: 'completed' });
      }
      return Response.json({ success: true, marked_completed: pending.length });
    }

    const requested = Array.isArray(body.lineItems) ? body.lineItems : [];
    const lines = requested
      .map((item) => ({ id: variantGid(item?.variantId), quantity: Number(item?.quantity) }))
      .filter((item) => item.id && Number.isInteger(item.quantity) && item.quantity > 0);
    if (!lines.length) return Response.json({ error: 'No line items provided' }, { status: 400 });

    const shopify = storefrontConfig((name) => Deno.env.get(name), STOREFRONT_API_VERSION);
    if (!shopify.ok) return Response.json({ error: shopify.error }, { status: 503 });

    const response = await fetch(shopify.url, {
    signal: AbortSignal.timeout(10000),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': shopify.token,
      },
      body: JSON.stringify({ query: PRICE_QUERY, variables: { ids: lines.map((line) => line.id) } }),
    });
    if (!response.ok) return Response.json({ error: 'Shopify pricing is unavailable.' }, { status: 503 });
    const data = await response.json();
    const nodes = data?.data?.nodes || [];
    const priced = lines.map((line) => {
      const node = nodes.find((item) => item?.id === line.id);
      if (!node?.availableForSale || !node.price?.amount) return null;
      return { quantity: line.quantity, unitAmount: String(node.price.amount), currency: node.price.currencyCode };
    });
    if (priced.some((line) => !line)) {
      return Response.json({ error: 'A variant is unavailable at the current Shopify price.' }, { status: 409 });
    }

    const estimate = subtotalFromAuthoritativePrices(priced);
    if (!estimate.ok) return Response.json({ error: estimate.error }, { status: 502 });
    const decision = clientCartTotalDecision(estimate.subtotal, body.cartTotal);

    const storedLines = sanitizeAbandonedLines(requested);
    const row = {
      name: typeof body.name === 'string' ? body.name.slice(0, 200) : '',
      line_items: storedLines,
      cart_total: Number(decision.cart_total),
      description: decision.mismatch ? 'price_mismatch' : '',
      status: 'pending',
      klaviyo_triggered: false,
    };
    const existing = await base44.asServiceRole.entities.AbandonedCheckout.filter({ email, status: 'pending' });
    if (existing.length > 0) {
      await base44.asServiceRole.entities.AbandonedCheckout.update(existing[0].id, row);
    } else {
      await base44.asServiceRole.entities.AbandonedCheckout.create({ email, ...row });
    }
    return Response.json({ success: true, cart_total: decision.cart_total, price_mismatch: decision.mismatch });
  } catch (error) {
    console.error('captureCheckoutSession error:', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: 'Could not save the checkout session.' }, { status: 500 });
  }
});
