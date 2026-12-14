export type RoleUser = { role?: string | null } | null | undefined;

/**
 * Admin authorization. Compare the role with ===.
 * Negating the role first yields a boolean, and a boolean is never the admin string,
 * so that comparison never blocks a caller.
 */
export function isAdmin(user: RoleUser): boolean {
  return user?.role === "admin";
}
