import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { findMember, resolveStripeMembership, saveVerifiedMembership, synchronizeVerifiedMembership, publicMembership } from '../../shared/membershipLifecycle.ts';
import { getShopifyAdminSession, shopifyApiVersion } from '../../shared/shopifyMembershipAdmin.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

export default async function(req) {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const client = createClientFromRequest(req);
    if (!(await client.auth.isAuthenticated())) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const authenticatedUser = await client.auth.me();
    let body = await req.json();
    const parsed = parseFunctionInput("syncMemberTierToShopify", body);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    body = parsed.data;
    if (body.action === 'diagnostics') {
      if (authenticatedUser.role !== 'admin') return Response.json({ error: 'Admin access required.' }, { status: 403 });
      const session = await getShopifyAdminSession();
      const required = ['read_customers', 'write_customers', 'read_discounts', 'write_discounts'];
      return Response.json({ authenticated: true, apiVersion: shopifyApiVersion, grantedScopes: session.scopes, requiredScopes: required, missingScopes: required.filter(scope => !session.scopes.includes(scope) && !session.scopes.includes(scope.replace('read_', 'write_'))), discountArchitecture: 'customer-segment automatic discounts', checkoutAuthentication: 'Shopify Customer Account API OAuth, configuration still required' });
    }
    let user = authenticatedUser;
    if (body.memberId) {
      if (user.role !== 'admin') return Response.json({ error: 'Admin access required for background synchronization.' }, { status: 403 });
      const record = await client.asServiceRole.entities.MemberSubscriber.get(body.memberId);
      if (!record?.member_user_id) return Response.json({ error: 'The member must first sign in to establish an authenticated account link.' }, { status: 409 });
      user = await client.asServiceRole.entities.User.get(record.member_user_id);
    }
    if (!user?.email) return Response.json({ error: 'An authenticated member email is required.' }, { status: 400 });
    const existing = await findMember(client, user);
    if (!existing) return Response.json({ error: 'Membership not found.' }, { status: 404 });
    const entitlement = await resolveStripeMembership(user.email.toLowerCase(), user.id);
    let member = await saveVerifiedMembership(client, user, existing, entitlement);
    member = await synchronizeVerifiedMembership(client, member);
    return Response.json({ member: publicMembership(member), synchronized: member.shopify_sync_status === 'synced' }, { status: member.shopify_sync_status === 'synced' ? 200 : 409 });
  } catch (error) {
    return Response.json({ error: error.message || 'Membership synchronization failed.' }, { status: error.status || 500 });
  }
}