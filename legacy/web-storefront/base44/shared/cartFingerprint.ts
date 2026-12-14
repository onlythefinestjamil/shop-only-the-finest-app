export function hashString(value: unknown): string {
  let hash = 5381;
  const text = String(value ?? "");
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) + hash) ^ text.charCodeAt(index);
  }
  return (hash >>> 0).toString(16);
}

type FingerprintItem = {
  variantId?: string;
  variant_id?: string;
  quantity?: number;
};

export function cartFingerprint(items: FingerprintItem[] | null | undefined) {
  const lineItems = (items || [])
    .map((item) => ({
      variant_id: String(item.variantId || item.variant_id || ""),
      quantity: Number(item.quantity) || 0,
    }))
    .filter((item) => item.variant_id && item.quantity > 0)
    .sort((a, b) => a.variant_id.localeCompare(b.variant_id) || a.quantity - b.quantity);
  return {
    fingerprint: hashString(JSON.stringify(lineItems)),
    lineItems,
  };
}

export function fingerprintsMatch(expected: string | null | undefined, lineItems: FingerprintItem[] | null | undefined): boolean {
  if (!expected) return false;
  return cartFingerprint(lineItems).fingerprint === expected;
}
