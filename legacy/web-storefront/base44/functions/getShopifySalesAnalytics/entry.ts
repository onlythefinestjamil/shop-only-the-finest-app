import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';
import { requireShopifyDomain } from '../../shared/shopifyEnv.ts';
import { requireAdmin } from '../../shared/callerAuth.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

const ADMIN_API_VERSION = '2024-10';
const MAX_PAGES = 20; // safety cap (250 orders/page = 5000 orders max)

// ── Token caching (tokens expire after 24h) ───────────────────────
let cachedToken: string | null = null;
let cachedDomain = "";
let tokenExpiry = 0;

async function getAccessToken(domain: string): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedDomain === domain && now < tokenExpiry - 60_000) return cachedToken;

  const clientId = secrets.get('SHOPIFY_CLIENT_ID');
  const clientSecret = secrets.get('SHOPIFY_CLIENT_SECRET');
  if (!clientId || !clientSecret) {
    throw new Error('Shopify Client ID and Client Secret are not configured');
  }

  const res = await fetch(`https://${domain}/admin/oauth/access_token`, {
    signal: AbortSignal.timeout(10000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Shopify token exchange failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  cachedDomain = domain;
  tokenExpiry = now + (data.expires_in || 86399) * 1000;
  return cachedToken;
}

export default async function(req: Request): Promise<Response> {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    // ── Admin-only access ─────────────────────────────────────────
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if ("response" in gate) return gate.response;

    const shop = requireShopifyDomain((name) => Deno.env.get(name));
    if (!shop.ok) return Response.json({ error: shop.error }, { status: 503 });
    const token = await getAccessToken(shop.domain);

    // ── Parse date range ──────────────────────────────────────────
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const parsed = parseFunctionInput("getShopifySalesAnalytics", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    const days = Math.min(Math.max(parseInt(body.days) || 90, 7), 365);

    const now = new Date();
    const minDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const createdAtMin = minDate.toISOString();

    // ── Fetch orders with pagination ──────────────────────────────
    let allOrders: any[] = [];
    let pageInfo: string | null = null;
    let hasMore = true;
    let pageCount = 0;

    while (hasMore && pageCount < MAX_PAGES) {
      let url = `https://${shop.domain}/admin/api/${ADMIN_API_VERSION}/orders.json?status=any&limit=250&created_at_min=${createdAtMin}`;
      if (pageInfo) url += `&page_info=${pageInfo}`;

      const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
        headers: { 'X-Shopify-Access-Token': token },
      });

      if (!response.ok) {
        const errText = await response.text();
        return Response.json(
          { error: `Shopify Admin API error: ${response.status}`, details: errText },
          { status: 502 }
        );
      }

      const data = await response.json();
      allOrders = allOrders.concat(data.orders || []);

      // Shopify uses a Link header for cursor-based pagination
      const linkHeader = response.headers.get('Link') || '';
      const nextMatch = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
      if (nextMatch) {
        const nextUrl = new URL(nextMatch[1]);
        pageInfo = nextUrl.searchParams.get('page_info');
        hasMore = true;
      } else {
        hasMore = false;
      }
      pageCount++;
    }

    // ── Aggregate metrics ──────────────────────────────────────────
    let totalRevenue = 0;
    let orderCount = 0;
    const dailyRevenue: Record<string, { revenue: number; orders: number }> = {};
    const productAgg: Record<string, { title: string; units: number; revenue: number }> = {};
    const customerAgg: Record<string, any> = {};

    for (const order of allOrders) {
      if (order.cancelled_at) continue;

      const revenue = parseFloat(order.total_price || '0');
      totalRevenue += revenue;
      orderCount++;

      // Daily trend
      const date = (order.created_at || '').slice(0, 10);
      if (!dailyRevenue[date]) dailyRevenue[date] = { revenue: 0, orders: 0 };
      dailyRevenue[date].revenue += revenue;
      dailyRevenue[date].orders += 1;

      // Top products
      for (const item of (order.line_items || [])) {
        const pid = String(item.product_id || item.id || 'unknown');
        const title = item.title || 'Unknown Product';
        const qty = item.quantity || 0;
        const lineRevenue = parseFloat(item.price || '0') * qty;
        if (!productAgg[pid]) productAgg[pid] = { title, units: 0, revenue: 0 };
        productAgg[pid].units += qty;
        productAgg[pid].revenue += lineRevenue;
      }

      // Customer insights
      const email = (order.email || order.customer?.email || 'guest').toLowerCase();
      const firstName = order.customer?.first_name || '';
      const lastName = order.customer?.last_name || '';
      const name = (firstName || lastName)
        ? `${firstName} ${lastName}`.trim()
        : (order.name || 'Guest');
      if (!customerAgg[email]) {
        customerAgg[email] = {
          name,
          email,
          orders: 0,
          spend: 0,
          firstOrder: order.created_at,
          lastOrder: order.created_at,
        };
      }
      customerAgg[email].orders += 1;
      customerAgg[email].spend += revenue;
      if (order.created_at < customerAgg[email].firstOrder) customerAgg[email].firstOrder = order.created_at;
      if (order.created_at > customerAgg[email].lastOrder) customerAgg[email].lastOrder = order.created_at;
    }

    const aov = orderCount > 0 ? totalRevenue / orderCount : 0;

    const topProducts = Object.values(productAgg)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
      .map(p => ({ ...p, revenue: parseFloat(p.revenue.toFixed(2)) }));

    const topCustomers = Object.values(customerAgg)
      .sort((a: any, b: any) => b.spend - a.spend)
      .slice(0, 10)
      .map((c: any) => ({ ...c, spend: parseFloat(c.spend.toFixed(2)) }));

    const customerList = Object.values(customerAgg);
    const totalCustomers = customerList.length;
    const newCustomers = customerList.filter((c: any) => c.orders === 1).length;
    const returningCustomers = customerList.filter((c: any) => c.orders > 1).length;
    const repeatRate = totalCustomers > 0 ? (returningCustomers / totalCustomers) * 100 : 0;

    const trend = Object.entries(dailyRevenue)
      .map(([date, v]) => ({ date, revenue: parseFloat(v.revenue.toFixed(2)), orders: v.orders }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return Response.json({
      summary: {
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        orderCount,
        aov: parseFloat(aov.toFixed(2)),
        totalCustomers,
        newCustomers,
        returningCustomers,
        repeatRate: parseFloat(repeatRate.toFixed(1)),
        days,
        ordersFetched: allOrders.length,
      },
      trend,
      topProducts,
      topCustomers,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}