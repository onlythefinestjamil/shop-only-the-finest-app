/** Document titles for the Expo web build. The live site is still the other repo. */

export type PageMeta = { title: string; description: string };

export const PAGE_META: Record<string, PageMeta> = {
  '/': {
    title: 'Only The Finest | Premium Streetwear',
    description: 'Premium streetwear from Only The Finest. Shop the catalog, collections, and membership.',
  },
  '/shop': {
    title: 'Shop | Only The Finest',
    description: 'Browse Only The Finest. Prices and inventory come from the headless Shopify catalog.',
  },
  '/collections': {
    title: 'Collections | Only The Finest',
    description: 'Shop Only The Finest collections. Juke The Movement and Athos merch are not sold here.',
  },
  '/product': {
    title: 'Product | Only The Finest',
    description: 'Product details, sizes, and checkout for Only The Finest.',
  },
  '/cart': {
    title: 'Cart | Only The Finest',
    description: 'Review your Only The Finest cart. Payment happens on Shopify checkout.',
  },
  '/membership': {
    title: 'Membership | Only The Finest',
    description: 'Inner Circle, OTF Member, Certified Finest, Legacy Dropbox, and OTF Elite Vault. One Stripe membership on the app and the website.',
  },
  '/lookbook': {
    title: 'Lookbook | Only The Finest',
    description: 'Editorial looks from Only The Finest.',
  },
  '/about': {
    title: 'About | Only The Finest',
    description: 'Only The Finest is a premium streetwear house.',
  },
  '/contact': {
    title: 'Contact | Only The Finest',
    description: 'Reach Only The Finest support.',
  },
  '/faq': {
    title: 'FAQ | Only The Finest',
    description: 'Answers about orders, sizing, shipping, and membership.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Only The Finest',
    description: 'How Only The Finest handles account and order data.',
  },
  '/terms-of-service': {
    title: 'Terms | Only The Finest',
    description: 'Terms for using the Only The Finest store.',
  },
  '/shipping-policy': {
    title: 'Shipping | Only The Finest',
    description: 'Shipping times and complimentary shipping for Only The Finest orders.',
  },
  '/return-policy': {
    title: 'Returns | Only The Finest',
    description: 'How returns work for Only The Finest orders.',
  },
  '/refund-policy': {
    title: 'Refunds | Only The Finest',
    description: 'How refunds work for Only The Finest orders.',
  },
};

export function metaForPath(pathname: string): PageMeta {
  const path = (pathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  if (PAGE_META[path]) return PAGE_META[path];
  if (path.startsWith('/products') || path.startsWith('/product')) return PAGE_META['/product'];
  if (path.startsWith('/collections')) return PAGE_META['/collections'];
  return PAGE_META['/'];
}
