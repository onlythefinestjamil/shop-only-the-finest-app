/** Apple and Google both treat 44pt as the smallest comfortable control. */
export const MIN_HIT_PT = 44;

/** Extra slop so a smaller visual control still has a 44pt target. */
export function hitSlopFor(visualSize: number): number {
  return Math.max(0, Math.ceil((MIN_HIT_PT - visualSize) / 2));
}
