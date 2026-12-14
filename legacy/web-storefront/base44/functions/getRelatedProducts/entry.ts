import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

import { parseFunctionInput, safeSearchTags } from '../../shared/functionInputs.ts';
import { storefrontConfig } from '../../shared/shopifyEnv.ts';

const STOREFRONT_API_VERSION = '2024-10';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const shopify = storefrontConfig((name) => Deno.env.get(name), STOREFRONT_API_VERSION);
    if (!shopify.ok) return Response.json({ error: shopify.error }, { status: 503 });
    const token = shopify.token;

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const parsed = parseFunctionInput("getRelatedProducts", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;

    const { collectionHandle, currentProductId, tags = [], limit = 6 } = body;

    if (!collectionHandle && (!tags || tags.length === 0)) {
      return Response.json({ products: [] });
    }

    const gqlFetch = async (query, variables) => {
      const res = await fetch(`${shopify.url}`, {
    signal: AbortSignal.timeout(10000),
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': token,
        },
        body: JSON.stringify({ query, variables }),
      });
      return res.json();
    };

    let products = [];

    // Strategy 1: Fetch products from the same collection
    if (collectionHandle) {
      const collectionQuery = `
        query GetCollectionProducts($handle: String!, $first: Int!) {
          collection(handle: $handle) {
            products(first: $first, sortKey: BEST_SELLING) {
              edges {
                node {
                  id
                  title
                  handle
                  tags
                  priceRange {
                    minVariantPrice { amount currencyCode }
                    maxVariantPrice { amount currencyCode }
                  }
                  images(first: 2) {
                    edges { node { url altText } }
                  }
                  variants(first: 3) {
                    edges {
                      node {
                        id
                        availableForSale
                        selectedOptions { name value }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      `;
      const data = await gqlFetch(collectionQuery, { handle: collectionHandle, first: 20 });
      const raw = data?.data?.collection?.products?.edges?.map(e => e.node) || [];
      products = raw.filter(p => p.id !== currentProductId);
    }

    // Strategy 2: If collection yields fewer than limit, supplement with tag-based cross-sells
    const searchTags = safeSearchTags(tags);
    if (products.length < limit && searchTags.length > 0) {
      const tagQuery = searchTags.map((tag) => `tag:"${tag}"`).join(" OR ");
      const tagGqlQuery = `
        query GetTagProducts($query: String!, $first: Int!) {
          products(query: $query, first: $first, sortKey: BEST_SELLING) {
            edges {
              node {
                id
                title
                handle
                tags
                priceRange {
                  minVariantPrice { amount currencyCode }
                  maxVariantPrice { amount currencyCode }
                }
                images(first: 2) {
                  edges { node { url altText } }
                }
                variants(first: 3) {
                  edges {
                    node {
                      id
                      availableForSale
                      selectedOptions { name value }
                    }
                  }
                }
              }
            }
          }
        }
      `;
      const tagData = await gqlFetch(tagGqlQuery, { query: tagQuery, first: 20 });
      const tagProducts = tagData?.data?.products?.edges?.map(e => e.node) || [];

      // Merge, deduplicate, exclude current product
      const existingIds = new Set(products.map(p => p.id));
      for (const p of tagProducts) {
        if (p.id !== currentProductId && !existingIds.has(p.id)) {
          products.push(p);
          existingIds.add(p.id);
        }
      }
    }

    // Score products: more shared tags = higher score (cross-sell ranking)
    const tagSet = new Set(tags);
    const scored = products.map(p => {
      const sharedTags = (p.tags || []).filter(t => tagSet.has(t)).length;
      return { ...p, _score: sharedTags };
    }).sort((a, b) => b._score - a._score);

    // Return formatted result
    const result = scored.slice(0, limit).map(p => {
      const firstImage = p.images?.edges?.[0]?.node || {};
      const min = parseFloat(p.priceRange?.minVariantPrice?.amount || 0);
      const max = parseFloat(p.priceRange?.maxVariantPrice?.amount || min);
      return {
        id: p.id,
        title: p.title,
        handle: p.handle,
        tags: p.tags || [],
        image: firstImage.url || '',
        imageAlt: firstImage.altText || p.title,
        price: min === max ? `$${min}` : `From $${min}`,
        variants: p.variants?.edges?.map(e => e.node) || [],
      };
    });

    return Response.json({ products: result });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});