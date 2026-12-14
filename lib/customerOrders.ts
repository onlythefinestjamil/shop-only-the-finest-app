/**
 * Live listCustomerOrders. The server uses the signed-in account.
 * The client does not send an email.
 */

import { getBase44Client } from './base44';
import { mapStoreOrder, type StoreOrder } from './orders';

export type OrderHistory =
  | { status: 'ok'; orders: StoreOrder[] }
  | { status: 'signed-out' }
  | { status: 'unavailable' }
  | { status: 'failed' };

export function orderHistoryFromStatus(status: number): Exclude<OrderHistory, { status: 'ok' }> {
  if (status === 401) return { status: 'signed-out' };
  if (status === 503) return { status: 'unavailable' };
  return { status: 'failed' };
}

export function mapCustomerOrderList(payload: unknown): StoreOrder[] {
  const body = payload && typeof payload === 'object' && 'data' in payload
    ? (payload as { data?: unknown }).data
    : payload;
  const record = body && typeof body === 'object' ? body as { orders?: unknown } : null;
  if (!record || !Array.isArray(record.orders)) return [];
  return record.orders.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    return [mapStoreOrder(item as Record<string, unknown>)];
  });
}

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const value = error as { status?: unknown; response?: { status?: unknown } };
  if (typeof value.status === 'number') return value.status;
  if (typeof value.response?.status === 'number') return value.response.status;
  return null;
}

/** No email argument. A 401 or a missing session asks for sign-in. 503 means Admin read_orders is missing. */
export async function listCustomerOrders(): Promise<OrderHistory> {
  try {
    const client = getBase44Client();
    if (!(await client.auth.isAuthenticated())) return { status: 'signed-out' };
    const response = await client.functions.invoke('listCustomerOrders', {});
    return { status: 'ok', orders: mapCustomerOrderList(response) };
  } catch (error) {
    const status = statusOf(error);
    if (status == null) return { status: 'failed' };
    return orderHistoryFromStatus(status);
  }
}
