import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isCredentialFailure, needsFreeMember, sessionFromAuthResult } from "../src/lib/memberLogin.js";

describe("member login session", () => {
  it("keeps a signed-in user when member provisioning fails", () => {
    const user = { email: "member@example.com", id: "user_1" };
    const session = sessionFromAuthResult({ user, authError: null });
    expect(session.authenticated).toBe(true);
    expect(session.authError).toBeNull();
    expect(session.user).toBe(user);
  });

  it("treats only auth.me failures as logged out", () => {
    const denied = sessionFromAuthResult({
      user: null,
      authError: { status: 403, message: "forbidden" },
    });
    expect(denied.authenticated).toBe(false);
    expect(denied.authError.type).toBe("auth_required");
    expect(isCredentialFailure({ response: { status: 401 } })).toBe(true);
    expect(isCredentialFailure({ status: 500 })).toBe(false);
  });

  it("provisions a free member only when none exists", () => {
    expect(needsFreeMember(null)).toBe(true);
    expect(needsFreeMember([])).toBe(true);
    expect(needsFreeMember([{ id: "m1" }])).toBe(false);
  });

  it("does not keep a session when the user has no email", () => {
    expect(sessionFromAuthResult({ user: { id: "u1" }, authError: null }).authenticated).toBe(false);
  });

  it("labels a server failure separately from a signed-out session", () => {
    const session = sessionFromAuthResult({
      user: { email: "member@example.com", id: "user_1" },
      authError: { status: 500, message: "unavailable" },
    });
    expect(session.authenticated).toBe(false);
    expect(session.authError.type).toBe("unknown");
  });

  it("does not create MemberSubscriber from the browser", () => {
    const source = readFileSync("src/lib/AuthContext.jsx", "utf8");
    expect(source).not.toContain("MemberSubscriber.create");
    expect(source).toContain('action: \'join\'');
    expect(source).toContain("sessionFromAuthResult");
  });
});
