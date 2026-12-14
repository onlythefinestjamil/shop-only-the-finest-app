import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { requireSignedIn } from '../../shared/callerAuth.ts';
import { trackingDecision } from '../../shared/orderTracking.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

// The Storefront API cannot look an order up by number. This handler does
// not call Shopify and does not return where the order ships. Not deployed.
Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireSignedIn(base44);
    if ("response" in gate) return gate.response;

    let body = await req.json().catch(() => ({}));
    const parsed = parseFunctionInput("getOrderTracking", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const decision = trackingDecision(gate.user, body.email);
    return Response.json(decision.body, { status: decision.status });
  } catch {
    return Response.json({ error: "Order lookup failed." }, { status: 500 });
  }
});
