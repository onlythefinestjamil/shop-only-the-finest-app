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
