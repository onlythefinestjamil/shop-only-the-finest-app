import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { favoritesSyncEnabled } from './launchFlags';
import { isFavorite, migrateFavoriteIds, toggleFavorite, type FavoriteProduct } from './favoritesStore';
import { isHiddenFromShop } from './storefront';
import { SEED_PRODUCTS } from './shopify';

const KEY = '@otf/favorites';

type FavoritesValue = {
  ids: string[];
  ready: boolean;
  has: (product: FavoriteProduct) => boolean;
  toggle: (product: FavoriteProduct) => void;
};

const FavoritesContext = createContext<FavoritesValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
          const next = migrateFavoriteIds(parsed, SEED_PRODUCTS).filter((id) => !isHiddenFromShop({ id, handle: id }));
          setIds(next);
          if (next.join('\n') !== parsed.join('\n')) {
            AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
          }
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const toggle = useCallback((product: FavoriteProduct) => {
    if (isHiddenFromShop(product)) return;
    setIds((current) => {
      const next = toggleFavorite(current, product);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      if (favoritesSyncEnabled()) {
        // Base44 entity Favorite { product_id } is not in this app. Do not call it.
      }
      return next;
    });
  }, []);

  const value = useMemo<FavoritesValue>(
    () => ({
      ids,
      ready,
      has: (product) => isFavorite(ids, product),
      toggle,
    }),
    [ids, ready, toggle],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesValue {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error('useFavorites must be used inside FavoritesProvider');
  return value;
}
