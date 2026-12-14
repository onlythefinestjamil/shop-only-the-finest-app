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
    const parsed = parseFunctionInput("getShopifyCollections", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const { first = 50 } = body;

    const graphqlQuery = `
      query GetCollections($first: Int!) {
        collections(first: $first) {
          edges {
            node {
              id
              title
              handle
              description
              image {
                url
                altText
              }
              products(first: 100) {
                edges {
                  node {
                    id
                    title
                    handle
                    description
                    priceRange {
                      minVariantPrice {
                        amount
                        currencyCode
                      }
                      maxVariantPrice {
                        amount
                        currencyCode
                      }
                    }
                    images(first: 5) {
                      edges {
                        node {
                          url
                          altText
                        }
                      }
                    }
                    variants(first: 30) {
                      edges {
                        node {
                          id
                          title
                          availableForSale
                          selectedOptions {
                            name
                            value
                          }
                          price {
                            amount
                            currencyCode
                          }
                        }
                      }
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
      body: JSON.stringify({ query: graphqlQuery, variables: { first } }),
    });

    const data = await response.json();

    if (data.errors) {
      console.error('Shopify GraphQL errors:', data.errors);
      return Response.json({ error: 'Failed to fetch collections from Shopify' }, { status: 500 });
    }

    return Response.json(data.data.collections);
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});