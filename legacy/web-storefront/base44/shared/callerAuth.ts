import { isAdmin, type RoleUser } from "./authz.ts";

/** Set this in the Base44 console. Do not commit a value. */
export const AUTOMATION_SECRET_ENV = "OTF_AUTOMATION_SECRET";

/** Scheduled jobs must send this header. x-base44-automation is not accepted. */
export const AUTOMATION_SECRET_HEADER = "x-otf-automation-secret";

type AuthClient = {
  auth: {
    me: () => Promise<RoleUser & { id?: string; email?: string }>;
  };
};

export type SignedInUser = { id: string; email: string; role?: string | null };

function timingSafeEqual(left: string, right: string): boolean {
  const leftBytes = new TextEncoder().encode(left);
  const rightBytes = new TextEncoder().encode(right);
  const length = Math.max(leftBytes.length, rightBytes.length);
  let diff = leftBytes.length ^ rightBytes.length;
  for (let index = 0; index < length; index += 1) {
    diff |= (leftBytes[index] || 0) ^ (rightBytes[index] || 0);
  }
  return diff === 0;
}

export function automationSecretMatches(
  provided: string | null | undefined,
  configured: string | null | undefined,
): boolean {
  if (!configured || !provided) return false;
  return timingSafeEqual(provided, configured);
}

export function emailsMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  if (!left || !right) return false;
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export async function readSignedInUser(client: AuthClient): Promise<SignedInUser | null> {
  try {
    const user = await client.auth.me();
    if (!user?.id || !user.email) return null;
    return { id: user.id, email: user.email, role: user.role };
  } catch {
    return null;
  }
}

export function authenticationRequired() {
  return Response.json({ error: "Authentication required" }, { status: 401 });
}

export function adminRequired() {
  return Response.json({ error: "Admin access required" }, { status: 403 });
}

export async function requireSignedIn(client: AuthClient): Promise<{ user: SignedInUser } | { response: Response }> {
  const user = await readSignedInUser(client);
  if (!user) return { response: authenticationRequired() };
  return { user };
}

export async function requireAdmin(client: AuthClient): Promise<{ user: SignedInUser } | { response: Response }> {
  const gate = await requireSignedIn(client);
  if ("response" in gate) return gate;
  if (!isAdmin(gate.user)) return { response: adminRequired() };
  return gate;
}

/**
 * Scheduled callers must present OTF_AUTOMATION_SECRET.
 * A bare x-base44-automation header is ignored.
 * Manual callers must be admins.
 */
export async function requireAdminOrAutomation(
  client: AuthClient,
  headerSecret: string | null,
  configuredSecret: string | null | undefined,
): Promise<{ user: SignedInUser | null; scheduled: boolean } | { response: Response }> {
  if (automationSecretMatches(headerSecret, configuredSecret)) {
    return { user: null, scheduled: true };
  }
  const gate = await requireAdmin(client);
  if ("response" in gate) return gate;
  return { user: gate.user, scheduled: false };
}
