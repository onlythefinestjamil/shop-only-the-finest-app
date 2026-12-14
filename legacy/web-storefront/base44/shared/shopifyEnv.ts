/** myshopify host for API calls. Set per environment. Do not commit a store token. */
export const SHOPIFY_STORE_DOMAIN_ENV = "SHOPIFY_STORE_DOMAIN";

/** Must be the string "true" before the production shop host is allowed. */
export const SHOPIFY_ALLOW_PRODUCTION_ENV = "SHOPIFY_ALLOW_PRODUCTION";

export const SHOPIFY_STOREFRONT_TOKEN_ENV = "SHOPIFY_STOREFRONT_API_TOKEN";

export const PRODUCTION_SHOP_DOMAIN = "shoponlythefinest.myshopify.com";

export type ShopifyEnv = {
  SHOPIFY_STORE_DOMAIN?: string | null;
  SHOPIFY_ALLOW_PRODUCTION?: string | null;
  SHOPIFY_STOREFRONT_API_TOKEN?: string | null;
};

function normalizeDomain(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/\.$/, "");
}

export function resolveShopifyDomain(
  domainRaw: string | null | undefined,
  allowProduction: string | null | undefined,
): { ok: true; domain: string } | { ok: false; error: string } {
  const domain = normalizeDomain(domainRaw);
  if (!domain) {
    return {
      ok: false,
      error: "SHOPIFY_STORE_DOMAIN is not set. Refusing to call Shopify.",
    };
  }
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) {
    return { ok: false, error: "SHOPIFY_STORE_DOMAIN must be a *.myshopify.com host." };
  }
  if (domain === PRODUCTION_SHOP_DOMAIN && allowProduction !== "true") {
    return {
      ok: false,
      error: "Production Shopify host is blocked until SHOPIFY_ALLOW_PRODUCTION=true.",
    };
  }
  return { ok: true, domain };
}

export function storefrontConfig(
  get: (name: string) => string | undefined | null,
  apiVersion: string,
): { ok: true; domain: string; token: string; url: string } | { ok: false; error: string } {
  const domain = resolveShopifyDomain(get(SHOPIFY_STORE_DOMAIN_ENV), get(SHOPIFY_ALLOW_PRODUCTION_ENV));
  if (domain.ok === false) return { ok: false, error: domain.error };
  const token = String(get(SHOPIFY_STOREFRONT_TOKEN_ENV) || "");
  if (!token) return { ok: false, error: "SHOPIFY_STOREFRONT_API_TOKEN is not set." };
  return {
    ok: true,
    domain: domain.domain,
    token,
    url: `https://${domain.domain}/api/${apiVersion}/graphql.json`,
  };
}

export function requireShopifyDomain(
  get: (name: string) => string | undefined | null,
): { ok: true; domain: string } | { ok: false; error: string } {
  return resolveShopifyDomain(get(SHOPIFY_STORE_DOMAIN_ENV), get(SHOPIFY_ALLOW_PRODUCTION_ENV));
}

export function checkoutUrlAllowed(
  value: string,
  env: Pick<ShopifyEnv, "SHOPIFY_STORE_DOMAIN" | "SHOPIFY_ALLOW_PRODUCTION">,
): boolean {
  const domain = resolveShopifyDomain(env.SHOPIFY_STORE_DOMAIN, env.SHOPIFY_ALLOW_PRODUCTION);
  if (!domain.ok) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === domain.domain;
  } catch {
    return false;
  }
}
