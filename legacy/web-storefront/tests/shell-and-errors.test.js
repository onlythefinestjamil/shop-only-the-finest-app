import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metaForPath } from "../src/lib/routeMeta.js";
import { ERROR_REPORT_URL_ENV, reportError } from "../src/lib/errorReport.js";

describe("home screen shell", () => {
  it("does not cache checkout or account data in the service worker", () => {
    const worker = readFileSync("public/sw.js", "utf8");
    expect(worker).toContain("'/checkout'");
    expect(worker).toContain("'/profile'");
    expect(worker).toContain("'/membership'");
    expect(worker).toContain("'/api/'");
    expect(worker).toContain("if (isPrivate(requestUrl.pathname)) return;");
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('rel="manifest"');
    expect(html).toContain("apple-mobile-web-app-capable");
    const manifest = JSON.parse(readFileSync("public/manifest.json", "utf8"));
    expect(manifest.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
    expect(manifest.display).toBe("standalone");
  });
});

describe("staging share tags", () => {
  it("keeps a description on every primary route and stays noindex", () => {
    for (const path of ["/", "/catalog", "/lookbook", "/design-studio", "/faq", "/my-orders", "/unknown"]) {
      const meta = metaForPath(path);
      expect(meta.title.length).toBeGreaterThan(5);
      expect(meta.description.length).toBeGreaterThan(10);
    }
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain('property="og:title"');
    expect(html).toContain('content="noindex, nofollow"');
    expect(html).not.toContain("shoponlythefinest.myshopify.com");
  });
});

describe("error reporting", () => {
  it("logs when no report URL is configured", () => {
    const lines = [];
    const original = console.error;
    console.error = (...args) => lines.push(args.join(" "));
    try {
      reportError(new Error("boom"), { source: "test" });
    } finally {
      console.error = original;
    }
    expect(ERROR_REPORT_URL_ENV).toBe("VITE_ERROR_REPORT_URL");
    expect(lines.join("\n")).toContain("boom");
    expect(readFileSync(".env.example", "utf8")).toContain("VITE_ERROR_REPORT_URL=");
    expect(readFileSync(".env.example", "utf8")).not.toMatch(/VITE_ERROR_REPORT_URL=.+/);
  });
});
