import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  AUTOMATION_SECRET_ENV,
  AUTOMATION_SECRET_HEADER,
  automationSecretMatches,
  emailsMatch,
  requireAdminOrAutomation,
} from "../base44/shared/callerAuth.ts";

function clientWith(user) {
  return {
    auth: {
      me: async () => {
        if (user === "throw") throw new Error("no session");
        return user;
      },
    },
  };
}

const GUARDED = [
  "base44/functions/captureCheckoutSession/entry.ts",
  "base44/functions/notifyDropSubscribers/entry.ts",
  "base44/functions/notifyWaitlistMembers/entry.ts",
  "base44/functions/welcomeNewMember/entry.ts",
  "base44/functions/triggerAbandonedCheckout/entry.ts",
  "base44/functions/generateDesignImage/entry.ts",
  "base44/functions/generateDesignFromPrompt/entry.ts",
  "base44/functions/updateAffiliateCommissionRates/entry.ts",
  "base44/functions/monthlyAffiliateEmailSummary/entry.ts",
];

describe("caller authentication", () => {
  it("rejects a missing or wrong automation secret", () => {
    expect(automationSecretMatches(null, "secret")).toBe(false);
    expect(automationSecretMatches("secret", "")).toBe(false);
    expect(automationSecretMatches("nope", "secret")).toBe(false);
    expect(automationSecretMatches("secret", "secret")).toBe(true);
  });

  it("matches account emails case-insensitively", () => {
    expect(emailsMatch("A@Example.com", "a@example.com")).toBe(true);
    expect(emailsMatch("a@example.com", "b@example.com")).toBe(false);
  });

  it("does not treat the old automation header as authorization", async () => {
    const gate = await requireAdminOrAutomation(clientWith("throw"), "true", undefined);
    expect(gate.response.status).toBe(401);
  });

  it("accepts the shared secret and otherwise requires an admin", async () => {
    const scheduled = await requireAdminOrAutomation(clientWith("throw"), "scheduled-secret", "scheduled-secret");
    expect(scheduled.scheduled).toBe(true);

    const member = await requireAdminOrAutomation(
      clientWith({ id: "u1", email: "m@example.com", role: "user" }),
      null,
      "scheduled-secret",
    );
    expect(member.response.status).toBe(403);

    const admin = await requireAdminOrAutomation(
      clientWith({ id: "a1", email: "a@example.com", role: "admin" }),
      "true",
      "scheduled-secret",
    );
    expect(admin.scheduled).toBe(false);
    expect(admin.user.email).toBe("a@example.com");
  });

  it("documents the secret name and guards every side-effect handler", () => {
    expect(AUTOMATION_SECRET_ENV).toBe("OTF_AUTOMATION_SECRET");
    expect(AUTOMATION_SECRET_HEADER).toBe("x-otf-automation-secret");
    const example = readFileSync(".env.example", "utf8");
    expect(example).toContain("OTF_AUTOMATION_SECRET=");
    expect(example).not.toMatch(/OTF_AUTOMATION_SECRET=.+/);
    for (const file of GUARDED) {
      const source = readFileSync(file, "utf8");
      expect(source).toContain("callerAuth.ts");
      expect(source).not.toContain('x-base44-automation');
    }
  });
});
