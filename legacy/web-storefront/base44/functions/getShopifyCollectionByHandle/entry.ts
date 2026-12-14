import { storefrontConfig } from '../../shared/shopifyEnv.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

const STOREFRONT_API_VERSION = '2024-10';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const shopify = storefrontConfig((name) => Deno.env.get(name), STOREFRONT_API_VERSION);
    if (!shopify.ok) return Response.json({ error: shopify.error }, { status: 503 });
    const token = shopify.token;

    let body = {};
    try {
      body = await req.json();
    } catch (e) {}
    const parsed = parseFunctionInput("getShopifyCollectionByHandle", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const { handle, first = 50 } = body;

    if (!handle) {
      return Response.json({ error: 'Collection handle required' }, { status: 400 });
    }

    const graphqlQuery = `
      query GetCollection($handle: String!, $first: Int!) {
        collection(handle: $handle) {
          id
          title
          handle
          description
          image { url altText }
          products(first: $first) {
            edges {
              node {
                id
                title
                handle
                description
                priceRange {
                  minVariantPrice { amount currencyCode }
                  maxVariantPrice { amount currencyCode }
                }
                images(first: 5) {
                  edges { node { url altText } }
                }
                variants(first: 30) {
                  edges {
                    node {
                      id
                      title
                      availableForSale
                      selectedOptions { name value }
                      price { amount currencyCode }
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    const response = await fetch(`${shopify.url}`, {
    signal: AbortSignal.timeout(10000),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token,
      },
      body: JSON.stringify({ query: graphqlQuery, variables: { handle, first } }),
    });

    const data = await response.json();

    if (data.errors) {
      return Response.json({ error: 'Failed to fetch collection' }, { status: 500 });
    }

    return Response.json(data.data.collection);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});