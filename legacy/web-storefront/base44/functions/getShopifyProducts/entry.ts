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
    } catch (e) {
      // Empty body is fine
    }
    const parsed = parseFunctionInput("getShopifyProducts", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const { query = '', first = 250, after = null } = body;

    const graphqlQuery = `
      query GetProducts($first: Int!, $after: String) {
        products(first: $first, after: $after) {
          edges {
            node {
              id
              title
              handle
              productType
              priceRange {
                minVariantPrice {
                  amount
                  currencyCode
                }
              }
              images(first: 1) {
                edges {
                  node {
                    url
                  }
                }
              }
            }
          }
          pageInfo {
            hasNextPage
            endCursor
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
      body: JSON.stringify({
        query: graphqlQuery,
        variables: { first, after },
      }),
    });

    const data = await response.json();

    if (data.errors) {
      console.error('Shopify GraphQL errors:', data.errors);
      return Response.json({ error: 'Failed to fetch products from Shopify' }, { status: 500 });
    }

    const products = data.data.products.edges.map(edge => {
      const node = edge.node;
      return {
        id: node.id,
        title: node.title,
        handle: node.handle,
        price: node.priceRange?.minVariantPrice?.amount || '0.00',
        image: node.images?.edges[0]?.node?.url || '',
        category: node.productType || 'General'
      };
    });

    return Response.json({ products });
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
