/** Local wishlist. Account sync stays off until a Base44 Favorite entity exists. */

export function toggleFavoriteId(ids: string[], productId: string): string[] {
  return ids.includes(productId) ? ids.filter((id) => id !== productId) : [...ids, productId];
}
