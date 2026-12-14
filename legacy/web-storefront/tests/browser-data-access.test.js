import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function filesUnder(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) filesUnder(full, acc);
    else if (/\.(js|jsx)$/.test(name)) acc.push(full);
  }
  return acc;
}

describe("browser data access", () => {
  it("does not call the service role from the browser", () => {
    const hits = filesUnder("src").filter((file) => readFileSync(file, "utf8").includes("asServiceRole"));
    expect(hits).toEqual([]);
    expect(readFileSync("src/components/otf/AffiliateDashboardCard.jsx", "utf8")).toContain("base44.entities.Affiliate.list");
    expect(readFileSync("src/components/otf/dashboard/AdminDashboardMetrics.jsx", "utf8")).toContain("base44.entities.AffiliateOrder.list");
    expect(readFileSync("src/components/otf/dashboard/AdminDashboardMetrics.jsx", "utf8")).toContain("base44.entities.MemberReward.list");
  });
});
