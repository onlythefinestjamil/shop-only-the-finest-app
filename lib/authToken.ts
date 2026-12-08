/**
 * Read an OAuth access token from a callback URL.
 * The fragment is preferred. Base44 still appends the token as a query parameter;
 * that value is accepted so sign-in can finish, and the URL itself is never stored.
 */
export function readAccessToken(callbackUrl: string): string | null {
  const hashIndex = callbackUrl.indexOf('#');
  if (hashIndex >= 0) {
    const fromHash = new URLSearchParams(callbackUrl.slice(hashIndex + 1)).get('access_token');
    if (fromHash) return fromHash;
  }
  try {
    return new URL(callbackUrl).searchParams.get('access_token');
  } catch {
    return null;
  }
}
