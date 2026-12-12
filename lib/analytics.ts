/**
 * Provider-agnostic analytics. The default provider records nothing.
 * Swap `setAnalyticsProvider` when Jamil picks a vendor. No keys live here.
 */

export type AnalyticsEvent = 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase' | 'sign_up' | 'login' | 'search';

export type AnalyticsParams = Record<string, string | number | boolean | null>;

export type AnalyticsProvider = {
  track: (event: AnalyticsEvent, params?: AnalyticsParams) => void;
};

const noop: AnalyticsProvider = { track: () => {} };

let provider: AnalyticsProvider = noop;

export function setAnalyticsProvider(next: AnalyticsProvider | null): void {
  provider = next ?? noop;
}

export function track(event: AnalyticsEvent, params?: AnalyticsParams): void {
  provider.track(event, params);
}
