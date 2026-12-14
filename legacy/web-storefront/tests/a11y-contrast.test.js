import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function linear(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function contrast(foreground, background) {
  const lum = (rgb) => 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  const lighter = Math.max(lum(foreground), lum(background));
  const darker = Math.min(lum(foreground), lum(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function hslToRgb(hue, saturation, lightness) {
  const s = saturation / 100;
  const l = lightness / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else [r, g, b] = [x, c, 0];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

describe("gold text contrast", () => {
  it("uses a solid gold that clears 4.5:1 on obsidian for translucent gold utilities", () => {
    const css = readFileSync("src/index.css", "utf8");
    const block = css.slice(css.indexOf(".text-gold\\/30"));
    const match = block.match(/color: hsl\((\d+) (\d+)% (\d+)%\)/);
    expect(match).toBeTruthy();
    const rgb = hslToRgb(Number(match[1]), Number(match[2]), Number(match[3]));
    const ratio = contrast(rgb, [10, 10, 10]);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(css).toContain(".text-gold\\/40");
    expect(css).toContain(".text-gold\\/50");
    const muted = css.slice(css.indexOf(".text-muted-foreground\\/30"));
    const mutedColor = muted.match(/color: hsl\((\d+) (\d+)% (\d+)%\)/);
    expect(mutedColor).toBeTruthy();
    const mutedRgb = hslToRgb(Number(mutedColor[1]), Number(mutedColor[2]), Number(mutedColor[3]));
    expect(contrast(mutedRgb, [18, 18, 18])).toBeGreaterThanOrEqual(4.5);
  });
});
