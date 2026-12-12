/** Local wishlist. Account sync stays off until a Base44 Favorite entity exists. */

export type FavoriteProduct = { id: string; handle?: string };

/** Handles stay stable when the live catalog replaces the sample ids. */
export function favoriteKeys(product: FavoriteProduct): string[] {
  return [product.handle, product.id].filter((key): key is string => Boolean(key));
}

export function isFavorite(ids: string[], product: FavoriteProduct): boolean {
  const keys = favoriteKeys(product);
  return ids.some((id) => keys.includes(id));
}

export function toggleFavorite(ids: string[], product: FavoriteProduct): string[] {
  const keys = favoriteKeys(product);
  if (ids.some((id) => keys.includes(id))) return ids.filter((id) => !keys.includes(id));
  return [...ids, product.handle || product.id];
}

export function toggleFavoriteId(ids: string[], productId: string): string[] {
  return toggleFavorite(ids, { id: productId });
}

/** Rewrite sample product ids to handles so a later live catalog still matches. */
export function migrateFavoriteIds(ids: string[], seed: FavoriteProduct[]): string[] {
  const handleById = new Map(seed.filter((product) => product.handle).map((product) => [product.id, product.handle as string]));
  return [...new Set(ids.map((id) => handleById.get(id) ?? id))];
}
