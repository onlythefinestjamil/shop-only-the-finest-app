/**
 * Runtime configuration for Only The Finest.
 *
 * Production is the default. Preview and standalone EAS profiles set
 * EXPO_PUBLIC_APP_ENV=staging. The staging Base44 app id is a placeholder
 * until Jamil supplies the real `only-the-finest-app` id. Do not invent one.
 *
 * The Base44 app id is a public identifier. The Shopify token never lives here.
 */

export const PRODUCTION_BASE44_APP_ID = '69ddebfc0f7c323042ac3a0c';
export const STAGING_APP_ID_PLACEHOLDER = 'REPLACE_WITH_STAGING_BASE44_APP_ID';

export type AppEnv = 'production' | 'staging';

export type RuntimeConfig = {
  appEnv: AppEnv;
  appId: string;
  /** False when a staging build is still on the placeholder id. */
  stagingConfigured: boolean;
  appBaseUrl: string;
  privacyPolicyUrl: string;
  termsUrl: string;
  serverUrl: string;
  configured: boolean;
};

export function resolveRuntimeConfig(env: Record<string, string | undefined> = process.env): RuntimeConfig {
  const appEnv: AppEnv = env.EXPO_PUBLIC_APP_ENV === 'staging' ? 'staging' : 'production';
  const stagingRaw = (env.EXPO_PUBLIC_STAGING_BASE44_APP_ID ?? '').trim();
  const stagingConfigured = stagingRaw.length > 0 && stagingRaw !== STAGING_APP_ID_PLACEHOLDER;
  const productionId = (env.EXPO_PUBLIC_BASE44_APP_ID ?? '').trim() || PRODUCTION_BASE44_APP_ID;
  const appId = appEnv === 'staging' ? (stagingConfigured ? stagingRaw : '') : productionId;

  return {
    appEnv,
    appId,
    stagingConfigured: appEnv === 'production' || stagingConfigured,
    appBaseUrl: env.EXPO_PUBLIC_APP_BASE_URL || 'https://www.shoponlythefinest.com',
    privacyPolicyUrl: env.EXPO_PUBLIC_PRIVACY_POLICY_URL || 'https://www.shoponlythefinest.com/privacy-policy',
    termsUrl: env.EXPO_PUBLIC_TERMS_URL || 'https://www.shoponlythefinest.com/terms-of-service',
    serverUrl: 'https://base44.app',
    configured: Boolean(appId),
  };
}

export const config = resolveRuntimeConfig();

export const SHOP_DOMAIN = 'https://www.shoponlythefinest.com';
export const CATALOG_URL = `${SHOP_DOMAIN}/catalog`;
/** Free shipping starts at this subtotal, in dollars. The cart message reads this number. */
export const FREE_SHIPPING_THRESHOLD = 100;
export const MAX_LINE_QUANTITY = 10;
export const MAX_CART_LINES = 30;

/**
 * Starting measurements in inches for oversized streetwear. These are not
 * garment specs from a tech pack. Each product's own size options still decide the variant.
 */
export const SIZE_GUIDE = {
  title: 'Size guide',
  note: 'A starting point for an oversized fit. Measure your body, then check the product options. This is not a garment spec.',
  rows: [
    { size: 'S', chest: '34–36', waist: '28–30' },
    { size: 'M', chest: '38–40', waist: '32–34' },
    { size: 'L', chest: '42–44', waist: '36–38' },
    { size: 'XL', chest: '46–48', waist: '40–42' },
  ],
} as const;

/**
 * Shop filters. Change handles and match strings here when the catalog trim lands.
 * `match` is matched against product type, collection, title, and tags.
 * `hero` stays empty until products carry a hero tag; the carousel falls back until then.
 */
export type ShopCollection = {
  handle: string;
  title: string;
  match: string[];
};

export { isJukeMerch, JUKE_PRODUCTS } from './jukeCatalog';

/**
 * Auto-renewable subscription ids. Placeholders until Jamil creates them in
 * App Store Connect and Play Console. No store shared secret or API key lives here.
 */
export const MEMBERSHIP_SUBSCRIPTIONS = [
  { tier: 'Inner Circle', productId: 'com.onlythefinest.shop.membership.inner_circle' },
  { tier: 'OTF Member', productId: 'com.onlythefinest.shop.membership.member' },
  { tier: 'Certified Finest', productId: 'com.onlythefinest.shop.membership.certified' },
  { tier: 'Legacy Dropbox', productId: 'com.onlythefinest.shop.membership.legacy' },
  { tier: 'OTF Elite Vault', productId: 'com.onlythefinest.shop.membership.vault' },
] as const;

export const SHOP_COLLECTIONS: ShopCollection[] = [
  { handle: 'signature-graphics', title: 'Signature Graphics', match: ['t-shirt', 'tee', 'polo', 'crop top', 'graphic'] },
  { handle: 'sets', title: 'Sets', match: ['set', 'tracksuit', 'sweatsuit', 'bundle'] },
  { handle: 'essentials', title: 'Essentials', match: ['hoodie', 'jogger', 'sweatpants', 'shorts', 'tank'] },
  { handle: 'hero', title: 'Hero', match: ['hero'] },
];
