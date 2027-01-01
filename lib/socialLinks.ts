/**
 * Shop Only The Finest social accounts.
 * Instagram matches shoponlythefinest.com. TikTok and YouTube stay off:
 * there is no verified Shop OTF account on those networks, and Juke The
 * Movement handles must not appear in this app.
 */

export const INSTAGRAM_HANDLE = 'shoponlythefinest';
export const INSTAGRAM_AT = `@${INSTAGRAM_HANDLE}`;
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;

export const SHOP_SOCIAL_LINKS = [
  {
    id: 'instagram',
    label: 'Instagram',
    handle: INSTAGRAM_AT,
    url: INSTAGRAM_URL,
  },
] as const;
