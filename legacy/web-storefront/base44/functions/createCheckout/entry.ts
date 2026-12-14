import { secrets } from 'base44:runtime';
import { checkoutUrlAllowed, storefrontConfig } from '../../shared/shopifyEnv.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

const STOREFRONT_API_VERSION = '2026-07';

function toGid(variantId) {
  return variantId.startsWith('gid://') ? variantId : `gid://shopify/ProductVariant/${variantId}`;
}

function shopifyRuntime() {
  return storefrontConfig((name) => {
    if (name === 'SHOPIFY_STOREFRONT_API_TOKEN') {
      try {
        return secrets.get(name) || Deno.env.get(name);
      } catch {
        return Deno.env.get(name);
      }
    }
    return Deno.env.get(name);
  }, STOREFRONT_API_VERSION);
}

async function shopifyGraphQL(shopify, query, variables) {
  const response = await fetch(shopify.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': shopify.token,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Shopify checkout request failed (${response.status}).`);
  return response.json();
}

export default async function(req) {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const shopify = shopifyRuntime();
    if (!shopify.ok) {
      return Response.json({ error: shopify.error }, { status: 503 });
    }

    let body = await req.json();
    const parsed = parseFunctionInput("createCheckout", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const { lineItems, email, shippingAddress } = body;

    if (!lineItems || lineItems.length === 0) {
      return Response.json({ error: 'No line items provided' }, { status: 400 });
    }

    // Shopify's supported Cart API supplies the checkout URL.
    // Its hostname is controlled by the primary domain in Shopify Settings.
    const cartMutation = `
      mutation cartCreate($input: CartInput!) {
        cartCreate(input: $input) {
          cart { id checkoutUrl }
          userErrors { field message }
        }
      }
    `;
    const data = await shopifyGraphQL(shopify, cartMutation, {
      input: { lines: lineItems.map(item => ({ merchandiseId: toGid(item.variantId), quantity: item.quantity })) },
    });

    if (data.errors) {
      console.error('createCheckout graphql error');
      return Response.json({ error: 'Could not start checkout.' }, { status: 502 });
    }

    const userErrors = data.data?.cartCreate?.userErrors;
    if (userErrors && userErrors.length > 0) {
      console.error('createCheckout user error');
      return Response.json({ error: 'Could not start checkout.' }, { status: 400 });
    }

    const checkoutUrl = data.data?.cartCreate?.cart?.checkoutUrl;
    if (!checkoutUrl || !checkoutUrlAllowed(String(checkoutUrl), {
      SHOPIFY_STORE_DOMAIN: Deno.env.get('SHOPIFY_STORE_DOMAIN'),
      SHOPIFY_ALLOW_PRODUCTION: Deno.env.get('SHOPIFY_ALLOW_PRODUCTION'),
    })) {
      return Response.json({ error: 'Checkout URL was not on the configured shop.' }, { status: 502 });
    }

    return Response.json({ checkoutUrl, success: true });
  } catch (error) {
    console.error('createCheckout error:', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: 'Could not start checkout.' }, { status: 500 });
  }
}