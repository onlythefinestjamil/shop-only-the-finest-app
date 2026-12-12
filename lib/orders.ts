/**
 * Order rows from Base44 `entities.Orders`.
 * Carrier tracking is not a separate function in this app. When the entity has
 * no tracking number or URL, the screen says the backend function `getOrderTracking`
 * is still required. See ORDER_TRACKING in launchFlags.
 */

export type StoreOrder = {
  id: string;
  number: string;
  total: number;
  status: string;
  date: string;
  items: number;
  trackingNumber: string | null;
  trackingUrl: string | null;
};

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function mapStoreOrder(raw: Record<string, unknown>): StoreOrder {
  const total = typeof raw.total_price === 'number'
    ? raw.total_price
    : typeof raw.total === 'number'
      ? raw.total
      : 0;
  return {
    id: String(raw.id ?? ''),
    number: String(raw.order_number ?? raw.number ?? '—'),
    total,
    status: String(raw.fulfillment_status ?? raw.status ?? 'Processing'),
    date: String(raw.created_date ?? raw.created_at ?? ''),
    items: typeof raw.item_count === 'number' ? raw.item_count : 0,
    trackingNumber: text(raw.tracking_number ?? raw.trackingNumber),
    trackingUrl: text(raw.tracking_url ?? raw.trackingUrl),
  };
}
