import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { accountDeletionBlockReason, buildDeletionAudit, deletionTargets } from '../../shared/accountDeletion.ts';
import { requireShopifyDomain } from '../../shared/shopifyEnv.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

const PAID_MEMBERSHIP_ERROR = 'This account has a paid membership. Cancel billing with support before deleting the account. No billing change was made.';

async function deleteMatches(entity, filter) {
  const rows = (await entity.filter(filter)) || [];
  for (const row of rows) {
    if (row?.id) await entity.delete(row.id);
  }
  return rows;
}

export default async function deleteAccount(req) {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    let user = null;
    try {
      user = await base44.auth.me();
    } catch {
      user = null;
    }
    if (!user?.email || !user?.id) {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const parsed = parseFunctionInput("deleteAccount", body);
    if (!parsed.ok) return Response.json({ error: 'Type DELETE to confirm account deletion.' }, { status: 400 });

    const membersByEmail = await base44.asServiceRole.entities.MemberSubscriber.filter({ email: user.email });
    const membersByUser = await base44.asServiceRole.entities.MemberSubscriber.filter({ member_user_id: user.id });
    const members = [...(membersByEmail || []), ...(membersByUser || [])];
    const blocked = members.find((member) => accountDeletionBlockReason(member));
    if (blocked) {
      return Response.json({ error: PAID_MEMBERSHIP_ERROR }, { status: 409 });
    }

    const shopifyCustomerId = members.find((member) => member?.shopify_customer_id)?.shopify_customer_id || "";
    const shopifyDomain = requireShopifyDomain((name) => Deno.env.get(name));
    const adminToken = Deno.env.get("SHOPIFY_ADMIN_ACCESS_TOKEN") || "";
    const klaviyoKey = Deno.env.get("KLAVIYO_API_KEY") || "";
    const plan = deletionTargets({
      shopifyCustomerId,
      shopifyReady: shopifyDomain.ok && Boolean(adminToken),
      klaviyoReady: Boolean(klaviyoKey),
    });

    const external = { shopify: plan.shopify, klaviyo: plan.klaviyo, stripe: plan.stripe };
    if (plan.shopify === "delete_customer" && shopifyDomain.ok) {
      external.shopify = await deleteShopifyCustomer(shopifyDomain.domain, adminToken, shopifyCustomerId);
    }
    if (plan.klaviyo === "suppress_profile") {
      external.klaviyo = await requestKlaviyoDeletion(klaviyoKey, user.email);
    }

    const seen = new Set();
    const memberIds = [];
    for (const member of members) {
      if (!member?.id || seen.has(member.id)) continue;
      seen.add(member.id);
      memberIds.push(member.id);
      await base44.asServiceRole.entities.MemberSubscriber.delete(member.id);
    }

    const shipping = await deleteMatches(base44.asServiceRole.entities.MemberShippingAddress, { email: user.email });
    const subscribers = await deleteMatches(base44.asServiceRole.entities.Subscriber, { email: user.email });
    const waitlist = await deleteMatches(base44.asServiceRole.entities.WaitlistSignup, { email: user.email });

    let authUserDeleted = false;
    try {
      await base44.asServiceRole.entities.User.delete(user.id);
      authUserDeleted = true;
    } catch {
      authUserDeleted = false;
    }

    const audit = buildDeletionAudit({
      userId: user.id,
      memberIds,
      shippingAddressIds: shipping.map((row) => row.id).filter(Boolean),
      subscriberIds: subscribers.map((row) => row.id).filter(Boolean),
      waitlistIds: waitlist.map((row) => row.id).filter(Boolean),
      authUserDeleted,
      shopifyCustomerId: external.shopify === "deleted" || external.shopify === "already_gone" ? shopifyCustomerId : "",
    });
    let auditPersisted = false;
    try {
      await base44.asServiceRole.entities.AuditLog.create(audit);
      auditPersisted = true;
    } catch {
      auditPersisted = false;
    }
    console.info("account_deletion_audit", JSON.stringify(audit));

    return Response.json({
      deleted: true,
      auth_user_deleted: authUserDeleted,
      base44_login: authUserDeleted ? "deleted" : "failed",
      audit_persisted: auditPersisted,
      audit,
      ...external,
    });
  } catch {
    return Response.json({ error: 'Account deletion failed.' }, { status: 500 });
  }
}

async function deleteShopifyCustomer(domain, token, customerId) {
  const id = String(customerId).split("/").pop();
  try {
    const response = await fetch(`https://${domain}/admin/api/2024-10/customers/${encodeURIComponent(id)}.json`, {
    signal: AbortSignal.timeout(10000),
      method: "DELETE",
      headers: { "X-Shopify-Access-Token": token },
    });
    if (response.status === 404) return "already_gone";
    if (!response.ok) return "failed";
    return "deleted";
  } catch {
    return "failed";
  }
}

async function requestKlaviyoDeletion(apiKey, email) {
  try {
    const response = await fetch("https://a.klaviyo.com/api/data-privacy-deletion-jobs", {
    signal: AbortSignal.timeout(10000),
      method: "POST",
      headers: {
        Authorization: `Klaviyo-API-Key ${apiKey}`,
        accept: "application/vnd.api+json",
        "content-type": "application/vnd.api+json",
        revision: "2024-10-15",
      },
      body: JSON.stringify({
        data: {
          type: "data-privacy-deletion-job",
          attributes: {
            profile: { data: { type: "profile", attributes: { email } } },
          },
        },
      }),
    });
    if (!response.ok) return "failed";
    return "requested";
  } catch {
    return "failed";
  }
}
