/**
 * Shopify Customer Account API shape for order history.
 * Placeholders only. This module never calls the network and never calls
 * Base44 entities.Orders. See docs/backend/orders.md.
 */

import { mapStoreOrder, type StoreOrder } from './orders';

export const CUSTOMER_ACCOUNT_SHOP_PLACEHOLDER = 'REPLACE_WITH_SHOPIFY_CUSTOMER_ACCOUNT_SHOP_ID';
export const CUSTOMER_ACCOUNT_CLIENT_PLACEHOLDER = 'REPLACE_WITH_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID';

export type CustomerAccountConfig = {
  shopId: string;
  clientId: string;
  configured: boolean;
};

export function resolveCustomerAccount(
  env: Record<string, string | undefined> = process.env,
): CustomerAccountConfig {
  const shopId = (env.EXPO_PUBLIC_SHOPIFY_CUSTOMER_ACCOUNT_SHOP_ID ?? '').trim();
  const clientId = (env.EXPO_PUBLIC_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID ?? '').trim();
  const configured = shopId.length > 0
    && shopId !== CUSTOMER_ACCOUNT_SHOP_PLACEHOLDER
    && clientId.length > 0
    && clientId !== CUSTOMER_ACCOUNT_CLIENT_PLACEHOLDER;
  return { shopId, clientId, configured };
}

/** Public Customer Account GraphQL endpoint. The shop id is not a secret. */
export function customerAccountGraphqlUrl(shopId: string): string {
  return `https://shopify.com/${encodeURIComponent(shopId)}/account/customer/api/2025-10/graphql`;
}

export function mapCustomerAccountOrders(payload: unknown): StoreOrder[] {
  if (!payload || typeof payload !== 'object') return [];
  const data = (payload as { data?: { customer?: { orders?: { nodes?: unknown[] } } } }).data;
  const nodes = data?.customer?.orders?.nodes;
  if (!Array.isArray(nodes)) return [];
  return nodes.flatMap((node) => {
    if (!node || typeof node !== 'object') return [];
    const record = node as Record<string, unknown>;
    return [mapStoreOrder({
      id: record.id,
      order_number: record.name,
      total_price: priceAmount(record.totalPrice),
      fulfillment_status: record.fulfillmentStatus ?? record.financialStatus,
      created_date: record.processedAt,
      item_count: lineCount(record.lineItems),
    })];
  });
}

function priceAmount(value: unknown): number {
  if (!value || typeof value !== 'object') return 0;
  const amount = (value as { amount?: unknown }).amount;
  const parsed = typeof amount === 'string' ? Number(amount) : typeof amount === 'number' ? amount : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function lineCount(value: unknown): number {
  if (!value || typeof value !== 'object') return 0;
  const nodes = (value as { nodes?: unknown[] }).nodes;
  return Array.isArray(nodes) ? nodes.length : 0;
}

/**
 * Orders stay empty until Jamil replaces both placeholders and a customer
 * token exists. Even then this function does not fetch. A later change can
 * send the Customer Account query. It must not call entities.Orders.
 */
export function customerOrdersResult(
  config: CustomerAccountConfig = resolveCustomerAccount(),
  accessToken: string | null = null,
  payload: unknown = null,
): { orders: StoreOrder[]; reason: 'unconfigured' | 'needs-token' | 'not-connected' | 'ready' } {
  if (!config.configured) return { orders: [], reason: 'unconfigured' };
  if (!accessToken) return { orders: [], reason: 'needs-token' };
  const orders = mapCustomerAccountOrders(payload);
  if (orders.length === 0) return { orders: [], reason: 'not-connected' };
  return { orders, reason: 'ready' };
}
