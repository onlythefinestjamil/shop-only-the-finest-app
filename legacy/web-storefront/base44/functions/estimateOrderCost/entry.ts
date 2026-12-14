import { storefrontConfig } from '../../shared/shopifyEnv.ts';
import { subtotalFromAuthoritativePrices, variantGid } from '../../shared/orderEstimate.ts';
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

// Prices come from Shopify variant nodes. Client money fields are ignored.
// Tax and shipping are left for hosted checkout. Not deployed.
Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const shopify = storefrontConfig((name) => Deno.env.get(name), STOREFRONT_API_VERSION);
    if (!shopify.ok) return Response.json({ error: shopify.error }, { status: 503 });

    let body = await req.json().catch(() => ({}));
    const parsed = parseFunctionInput("estimateOrderCost", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const requested = Array.isArray(body.lineItems) ? body.lineItems : [];
    const lines = requested
      .map((item) => ({ id: variantGid(item?.variantId), quantity: Number(item?.quantity) }))
      .filter((item) => item.id && Number.isInteger(item.quantity) && item.quantity > 0);
    if (!lines.length) return Response.json({ error: 'No line items provided' }, { status: 400 });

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
    return Response.json({ ...estimate, success: true });
  } catch {
    return Response.json({ error: 'Shopify pricing is unavailable.' }, { status: 503 });
  }
});
