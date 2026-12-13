import { Redirect, useLocalSearchParams } from 'expo-router';
import { safeRouteKey } from '../../lib/safeUrl';

/** Shopify storefront URLs use /products/{handle}. The in-app screen is /product/{handle}. */
export default function ShopifyProductLink() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const key = safeRouteKey(handle);
  if (!key) return <Redirect href="/shop" />;
  return <Redirect href={{ pathname: '/product/[id]', params: { id: key } }} />;
}
