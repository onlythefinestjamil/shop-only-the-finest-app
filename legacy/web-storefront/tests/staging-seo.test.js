import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metaForPath } from "../src/lib/routeMeta.js";

describe("staging seo", () => {
  it("gives catalog, product, checkout, and membership their own titles", () => {
    expect(metaForPath("/catalog").title).toMatch(/Catalog/);
    expect(metaForPath("/product").description).toMatch(/Product/);
    expect(metaForPath("/checkout").title).toMatch(/Checkout/);
    expect(metaForPath("/membership").description).toMatch(/Certified Finest/);
    expect(metaForPath("/profile").title).toMatch(/Account/);
  });

  it("keeps staging out of the index", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    const html = readFileSync("index.html", "utf8");
    expect(robots).toMatch(/Disallow:\s*\//);
    expect(robots).not.toMatch(/Sitemap:/);
    expect(sitemap).not.toMatch(/shoponlythefinest\.com/);
    expect(html).toContain('content="noindex, nofollow"');
  });
});
