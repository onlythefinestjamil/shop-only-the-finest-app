/**
 * Cart context — persisted shopping cart with AsyncStorage.
 *
 * Stores line items keyed by variant ID + selected options so the same product
 * in different sizes/colors is tracked separately. Quantity is adjustable.
 */

import { createContext, useContext, useEffect, useMemo, useCallback, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addCartLine, cartCount as countLines, cartSubtotal, clampCartLines, removeCartLine, setCartQuantity, variantCartKey } from './cartMath';
import { isHiddenFromShop } from './storefront';
import type { ShopifyProduct, ShopifyVariant } from './shopify';

export interface CartLine {
  /** Unique cart key: variantId or productId+options-hash. */
  key: string;
  productId: string;
  variantId: string;
  title: string;
  variantTitle: string;
  price: number;
  image: string | null;
  quantity: number;
  /** Selected option values, e.g. { Size: 'M', Color: 'Black' }. */
  options: Record<string, string>;
  url: string;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  addItem: (product: ShopifyProduct, variant: ShopifyVariant, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  restoreLine: (line: CartLine) => void;
  clear: () => void;
  /** True after saved Juke lines were removed on launch. */
  jukeDropped: boolean;
  dismissJukeNotice: () => void;
}

const CART_KEY = '@otf/cart';
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [jukeDropped, setJukeDropped] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CART_KEY)
      .then((stored) => {
        if (!stored) return;
        try {
          const parsed = JSON.parse(stored) as CartLine[];
          if (!Array.isArray(parsed)) return;
          const withoutJuke = parsed.filter((line) => !isHiddenFromShop({ title: line.title, url: line.url, id: line.productId, handle: line.url }));
          const kept = clampCartLines(withoutJuke);
          setLines(kept);
          if (withoutJuke.length !== parsed.length) setJukeDropped(true);
          if (JSON.stringify(kept) !== JSON.stringify(parsed)) {
            AsyncStorage.setItem(CART_KEY, JSON.stringify(kept)).catch(() => {});
          }
        } catch {
          /* ignore malformed */
        }
      })
      .catch(() => {});
  }, []);

  const persist = useCallback((next: CartLine[]) => {
    setLines(next);
    AsyncStorage.setItem(CART_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const addItem = useCallback(
    (product: ShopifyProduct, variant: ShopifyVariant, quantity = 1) => {
      if (isHiddenFromShop(product)) return;
      const key = variantCartKey(product.id, variant);
      const options: Record<string, string> = {};
      variant.selectedOptions.forEach((o) => {
        options[o.name] = o.value;
      });
      setLines((prev) => {
        const line: CartLine = {
          key,
          productId: product.id,
          variantId: variant.id,
          title: product.title,
          variantTitle: variant.title,
          price: variant.price,
          image: product.image,
          quantity,
          options,
          url: product.url,
        };
        const next = addCartLine(prev, line);
        AsyncStorage.setItem(CART_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [],
  );

  const updateQuantity = useCallback(
    (key: string, quantity: number) => {
      setLines((prev) => {
        const next = setCartQuantity(prev, key, quantity);
        AsyncStorage.setItem(CART_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [],
  );

  const removeItem = useCallback((key: string) => {
    setLines((prev) => {
      const next = removeCartLine(prev, key);
      AsyncStorage.setItem(CART_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const restoreLine = useCallback((line: CartLine) => {
    setLines((prev) => {
      const next = addCartLine(prev, line);
      AsyncStorage.setItem(CART_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clear = useCallback(() => persist([]), [persist]);
  const dismissJukeNotice = useCallback(() => setJukeDropped(false), []);

  const count = useMemo(() => countLines(lines), [lines]);
  const subtotal = useMemo(() => cartSubtotal(lines), [lines]);

  const value = useMemo<CartContextValue>(
    () => ({ lines, count, subtotal, addItem, updateQuantity, removeItem, restoreLine, clear, jukeDropped, dismissJukeNotice }),
    [lines, count, subtotal, addItem, updateQuantity, removeItem, restoreLine, clear, jukeDropped, dismissJukeNotice],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
