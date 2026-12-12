/**
 * Juke The Movement merch stays on the Juke app.
 * Vendor is only "Jukethemovement" on 10 of the 24. Tags are empty.
 * Five titles and handles do not contain "juke" (the graffiti blanks and
 * Black Logo Hoodie), so those are listed by handle, title, and Shopify id.
 * Anything else whose vendor, type, title, handle, or tags contain "juke"
 * is excluded too. Collection name alone is not enough: the OTF polo and
 * Petty Profits pieces that once sat in a Juke collection stay in this app.
 */

export type JukeFields = {
  id?: string;
  handle?: string;
  title?: string;
  vendor?: string;
  productType?: string;
  collection?: string;
  tags?: string[];
  url?: string;
};

export const JUKE_PRODUCTS = [
  { id: '7442831114390', handle: 'juke-hoodie-mens-bomber-jacket-1', title: 'Juke Hoodie Men\'s Bomber Jacket' },
  { id: '7442882265238', handle: 'black-logo-hoodie-mens-hoodie', title: 'Black Logo Hoodie Men\'s Hoodie' },
  { id: '7442742673558', handle: 'juke-hoodie-mens-hoodie', title: 'Juke Hoodie Men\'s Hoodie' },
  { id: '6737434935446', handle: 'juke-hoodie-womens-hoodie-1', title: 'Juke Hoodie Women\'s Hoodie' },
  { id: '6737438736534', handle: 'juke-hoodie-womens-cropped-hoodie', title: 'Juke Hoodie Women\'s Cropped Hoodie' },
  { id: '7441841553558', handle: 'juke-hoodie-mens-tee', title: 'Juke Hoodie Men\'s Tee' },
  { id: '6737420353686', handle: 'juke-hoodie-womens-tee', title: 'Juke Hoodie Women\'s Tee' },
  { id: '6737439817878', handle: 'juke-hoodie-womens-track-pants', title: 'Juke Hoodie Women\'s Track Pants' },
  { id: '6737439195286', handle: 'juke-hoodie-womens-mini-skirt', title: 'Juke Hoodie Women\'s Mini Skirt' },
  { id: '7394683682966', handle: 'juke-hoodie-womens-triangle-string-bikini', title: 'Juke Hoodie Women\'s Triangle String Bikini' },
  { id: '6737431134358', handle: 'juke-logo-hoodie-mens-hoodie', title: 'Juke Logo hoodie Men\'s Hoodie' },
  { id: '6737420943510', handle: 'juke-logo-hoodie-womens-hoodie', title: 'Juke Logo hoodie Women\'s Hoodie' },
  { id: '6737440899222', handle: 'juke-hoodie-red-mens-hoodie', title: 'juke hoodie red Men\'s Hoodie' },
  { id: '7442882560150', handle: 'juke-mc-purp-hoodie-mens-hoodie', title: 'Juke MC Purp Hoodie Men\'s Hoodie' },
  { id: '6737431855254', handle: 'graffiti-juke-hoodie-mens-hoodie-1', title: 'Only The Finest Graffiti Juke' },
  { id: '6737432314006', handle: 'graffiti-juke-hoodie-womens-hoodie-1', title: 'Graffiti Juke Hoodie Women\'s Hoodie' },
  { id: '7442743623830', handle: 'graffiti-juke-hoodie-mens-joggers-1', title: 'Graffiti Juke Hoodie Men\'s Joggers' },
  { id: '7441840373910', handle: 'juke-hoodie-mens-joggers-1', title: 'Juke Hoodie Men\'s Joggers' },
  { id: '7442744967318', handle: 'black-graffiti-tee-mens-premium-heavyweight-tee', title: 'Black Graffiti Tee Men\'s Premium Heavyweight Tee' },
  { id: '7441843028118', handle: 'black-graffiti-tee-mens-premium-heavyweight-sleeveless-hoodie-1', title: 'Black Graffiti Tee Men\'s Premium Heavyweight Sleeveless Hoodie' },
  { id: '7442745786518', handle: 'black-graffiti-tee-mens-swim-trunk-1', title: 'Black Graffiti Tee Men\'s Swim Trunk' },
  { id: '7441842798742', handle: 'graffiti-blue-mens-tee', title: 'Graffiti Juke Blue Men\'s Tee' },
  { id: '7441844109462', handle: 'juke-hoodie-mens-swim-trunk', title: 'Juke Graffiti Men\'s Swim Trunk' },
  { id: '7442832392342', handle: 'black-graffiti-tee-mens-jogger-shorts', title: 'Graffiti Black Jogger Shorts' },
] as const;

const JUKE_IDS = new Set<string>(JUKE_PRODUCTS.map((item) => item.id));
const JUKE_HANDLES = new Set<string>(JUKE_PRODUCTS.map((item) => item.handle));
const JUKE_TITLES = new Set<string>(JUKE_PRODUCTS.map((item) => item.title.toLowerCase()));

function handleFromUrl(url: string | undefined): string {
  if (!url) return '';
  const match = url.match(/\/(?:products|product)\/([^/?#]+)/i);
  if (!match) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function isJukeMerch(product: JukeFields): boolean {
  const id = (product.id ?? '').trim();
  const handle = (product.handle ?? handleFromUrl(product.url)).trim().toLowerCase();
  const title = (product.title ?? '').trim().toLowerCase();
  if (id && JUKE_IDS.has(id)) return true;
  if (handle && JUKE_HANDLES.has(handle)) return true;
  if (title && JUKE_TITLES.has(title)) return true;
  const fields = [product.vendor, product.productType, product.title, product.handle, ...(product.tags ?? [])];
  return fields.some((field) => typeof field === 'string' && /juke/i.test(field));
}
