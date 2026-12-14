import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KLAVIYO_TIMEOUT_MS, selectableSubscribers } from "../base44/shared/klaviyoSync.ts";

describe("Klaviyo subscriber sync", () => {
  it("skips invalid emails and times out outbound calls", () => {
    const result = selectableSubscribers([
      { email: "ok@example.com", name: "Ok" },
      { email: "not an email" },
      { email: "" },
      { name: "missing" },
    ]);
    expect(result.ready.map((row) => row.email)).toEqual(["ok@example.com"]);
    expect(result.skipped).toBe(3);
    expect(KLAVIYO_TIMEOUT_MS).toBe(10_000);

    const source = readFileSync("base44/functions/syncSubscribersToKlaviyo/entry.ts", "utf8");
    expect(source).toContain("req.method !== 'POST'");
    expect(source).toContain("selectableSubscribers");
    expect(source).toContain("AbortSignal.timeout(KLAVIYO_TIMEOUT_MS)");
  });
});
