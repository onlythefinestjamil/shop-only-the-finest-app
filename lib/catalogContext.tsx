/**
 * Catalog context — shared product catalog for Shop + Product Detail screens.
 * Loads from the Base44 server function (getShopifyProducts). When that is
 * unavailable the sample catalog is shown and labeled; it is not sold as live stock.
 */

import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from 'react';
import { fetchProducts, SEED_PRODUCTS, type ShopifyProduct } from './shopify';

interface CatalogContextValue {
  products: ShopifyProduct[];
  loading: boolean;
  /** True when the server returned live data (vs. seed fallback). */
  live: boolean;
  /** Set when the live catalog could not be loaded. */
  error: string | null;
  refresh: () => void;
  getById: (id: string) => ShopifyProduct | undefined;
  getByHandle: (handle: string) => ShopifyProduct | undefined;
  search: (query: string) => ShopifyProduct[];
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ShopifyProduct[]>(SEED_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyCatalog = useCallback((fetched: ShopifyProduct[] | null) => {
    if (fetched && fetched.length > 0) {
      setProducts(fetched);
      setLive(true);
      setError(null);
    } else {
      setProducts(SEED_PRODUCTS);
      setLive(false);
      setError('Live catalog is unavailable. Showing the saved catalog.');
    }
    setLoading(false);
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchProducts().then(applyCatalog, () => applyCatalog(null));
  }, [applyCatalog]);

  useEffect(() => {
    let cancelled = false;
    fetchProducts().then(
      (fetched) => {
        if (!cancelled) applyCatalog(fetched);
      },
      () => {
        if (!cancelled) applyCatalog(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [applyCatalog]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products,
      loading,
      live,
      error,
      refresh,
      getById: (id) => products.find((p) => p.id === id),
      getByHandle: (handle) => products.find((p) => p.handle === handle),
      search: (query) => {
        const q = query.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.productType.toLowerCase().includes(q) ||
            p.collection?.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)),
        );
      },
    }),
    [products, loading, live, error, refresh],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside CatalogProvider');
  return value;
}
