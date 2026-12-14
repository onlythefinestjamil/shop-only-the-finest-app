import { secrets } from 'base44:runtime';
import { requireShopifyDomain } from './shopifyEnv.ts';

export const shopifyApiVersion = '2026-07';
let cachedSession = null;

export async function getShopifyAdminSession() {
  const domain = requireShopifyDomain((name) => Deno.env.get(name));
  if (!domain.ok) throw new Error(domain.error);
  if (cachedSession && cachedSession.domain === domain.domain && Date.now() < cachedSession.expiresAt - 60000) return cachedSession;
  const clientId = secrets.get('SHOPIFY_CLIENT_ID');
  const clientSecret = secrets.get('SHOPIFY_CLIENT_SECRET');
  if (!clientId || !clientSecret) throw new Error('Shopify application credentials are not configured.');
  const response = await fetch(`https://${domain.domain}/admin/oauth/access_token`, {
    signal: AbortSignal.timeout(10000),
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' }),
  });
  if (!response.ok) throw new Error(`Shopify authentication failed (${response.status}).`);
  const token = await response.json();
  if (!token.access_token) throw new Error('Shopify did not return an access token.');
  const scopeResponse = await fetch(`https://${domain.domain}/admin/oauth/access_scopes.json`, {
    signal: AbortSignal.timeout(10000),
    headers: { 'X-Shopify-Access-Token': token.access_token },
  });
  if (!scopeResponse.ok) throw new Error(`Shopify permission lookup failed (${scopeResponse.status}).`);
  const scopeData = await scopeResponse.json();
  cachedSession = {
    domain: domain.domain,
    accessToken: token.access_token,
    scopes: (scopeData.access_scopes || []).map(scope => scope.handle),
    expiresAt: Date.now() + (token.expires_in || 86399) * 1000,
  };
  return cachedSession;
}

export async function shopifyAdminQuery(query, variables = {}) {
  const session = await getShopifyAdminSession();
  const response = await fetch(`https://${session.domain}/admin/api/${shopifyApiVersion}/graphql.json`, {
    signal: AbortSignal.timeout(10000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': session.accessToken },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`Shopify request failed (${response.status}).`);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map(error => error.message).join('; '));
  return result.data;
}

export async function writeShopifyMembership(member, value) {
  const session = await getShopifyAdminSession();
  if (!session.scopes.includes('write_customers')) {
    throw new Error('Shopify needs read_customers and write_customers permission before memberships can synchronize.');
  }
  const escapedEmail = member.email.replace(/[\\"]/g, character => `\\${character}`);
  const data = await shopifyAdminQuery(`query FindMember($query: String!) {
    customers(first: 10, query: $query) { nodes { id email tags } }
  }`, { query: `email:"${escapedEmail}"` });
  let customer = data.customers.nodes.find(item => item.email?.toLowerCase() === member.email.toLowerCase());
  if (!customer) {
    const created = await shopifyAdminQuery(`mutation CreateMember($input: CustomerInput!) {
      customerCreate(input: $input) { customer { id email tags } userErrors { message } }
    }`, { input: { email: member.email } });
    if (created.customerCreate.userErrors.length) throw new Error(created.customerCreate.userErrors.map(error => error.message).join('; '));
    customer = created.customerCreate.customer;
  }
  if (!customer?.id) throw new Error('The Shopify customer could not be identified.');
  if (member.shopify_customer_id && member.shopify_customer_id !== customer.id) {
    throw new Error('The saved Shopify customer does not match the authenticated member email.');
  }
  const membershipTags = new Set(['otf_free', 'otf_member_1499', 'otf_member_25', 'otf_member_50', 'otf_elite_100']);
  const tags = [...(customer.tags || []).filter(tag => !membershipTags.has(tag)), `otf_${value}`];
  const result = await shopifyAdminQuery(`mutation SetMember($input: CustomerInput!) {
    customerUpdate(input: $input) {
      customer { id metafield(namespace: "otf", key: "membership_tier") { value } }
      userErrors { message }
    }
  }`, { input: { id: customer.id, tags, metafields: [{ namespace: 'otf', key: 'membership_tier', type: 'single_line_text_field', value }] } });
  if (result.customerUpdate.userErrors.length) throw new Error(result.customerUpdate.userErrors.map(error => error.message).join('; '));
  if (result.customerUpdate.customer?.metafield?.value !== value) throw new Error('Shopify did not confirm the membership tier write.');
  return customer.id;
}