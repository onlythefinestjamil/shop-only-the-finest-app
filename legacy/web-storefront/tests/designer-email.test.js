import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { designRecordFromSession, sessionEmailOrNull } from "../base44/shared/designerIdentity.ts";
import { signedInDesignerEmail } from "../src/lib/designerSession.js";

describe("designer email", () => {
  it("stores the signed-in email and ignores the form email", () => {
    const row = designRecordFromSession("submission", {
      title: "Neon",
      designer_email: "other@example.com",
      designer_name: "Jordan",
    }, "Owner@Example.com");
    expect(row.designer_email).toBe("owner@example.com");
    expect(row.title).toBe("Neon");
    expect(JSON.stringify(row)).not.toContain("other@example.com");
    expect(sessionEmailOrNull("not an email")).toBeNull();
  });

  it("reads only the signed-in account", async () => {
    const client = { auth: { me: async () => ({ email: "a@example.com" }) } };
    expect(await signedInDesignerEmail(client)).toBe("a@example.com");
    expect(await signedInDesignerEmail({ auth: { me: async () => { throw new Error("no"); } } })).toBeNull();
  });

  it("does not submit a designer email typed into the form", () => {
    for (const file of [
      "src/components/design/AIDesignTool.jsx",
      "src/components/design/CustomMerchBuilder.jsx",
    ]) {
      const source = readFileSync(file, "utf8");
      expect(source).toContain("signedInDesignerEmail");
      expect(source).toContain('invoke("submitDesign"');
      expect(source).not.toContain("designerEmail");
      expect(source).not.toContain("designer_email: designerEmail");
      expect(source).not.toContain('type="email"');
    }
    const handler = readFileSync("base44/functions/submitDesign/entry.ts", "utf8");
    expect(handler).toContain("requireSignedIn");
    expect(handler).toContain("designRecordFromSession");
    expect(handler).not.toContain("body.designer_email");
  });
});
