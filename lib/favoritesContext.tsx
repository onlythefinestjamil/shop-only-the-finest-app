import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { favoritesSyncEnabled } from './launchFlags';
import { toggleFavoriteId } from './favoritesStore';

const KEY = '@otf/favorites';

type FavoritesValue = {
  ids: string[];
  ready: boolean;
  has: (productId: string) => boolean;
  toggle: (productId: string) => void;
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
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) setIds(parsed);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const toggle = useCallback((productId: string) => {
    setIds((current) => {
      const next = toggleFavoriteId(current, productId);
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
      has: (productId) => ids.includes(productId),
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
