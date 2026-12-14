import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("chart loading", () => {
  it("does not put recharts in the entry manual chunk", () => {
    const vite = readFileSync("vite.config.js", "utf8");
    expect(vite).not.toContain("recharts");
    expect(vite).not.toContain("d3-");
  });

  it("loads charts from the inner circle and sales routes", () => {
    const inner = readFileSync("src/pages/InnerCircle.jsx", "utf8");
    const sales = readFileSync("src/pages/SalesDashboard.jsx", "utf8");
    expect(inner).toContain('lazy(() => import("../components/otf/dashboard/SpendingHistory"))');
    expect(sales).toContain('lazy(() => import("@/components/admin/SalesTrendChart"))');
    expect(inner).not.toContain('from "../components/otf/dashboard/SpendingHistory"');
    expect(sales).not.toContain('from "@/components/admin/SalesTrendChart"');
  });
});
