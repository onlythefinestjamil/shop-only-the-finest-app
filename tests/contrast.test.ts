import assert from 'node:assert/strict';
import { test } from 'node:test';
import { palette } from '../lib/designTokens';
import { setCrashAdapter, reportCrash } from '../lib/crashReporting';

function channel(hex: string, index: number): number {
  const value = parseInt(hex.slice(index, index + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function contrast(foreground: string, background: string): number {
  const lum = (hex: string) => {
    const h = hex.replace('#', '');
    return 0.2126 * channel(h, 0) + 0.7152 * channel(h, 2) + 0.0722 * channel(h, 4);
  };
  const a = lum(foreground);
  const b = lum(background);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

test('status colors stay readable on dark and light backgrounds', () => {
  const pairs: [string, string][] = [
    [palette.mutedOnDark, palette.ink],
    [palette.white, palette.ink],
    [palette.successOnDark, palette.ink],
    [palette.warningOnDark, palette.ink],
    [palette.errorOnDark, palette.ink],
    [palette.ink, palette.paper],
    [palette.mutedOnLight, palette.paper],
    [palette.successOnLight, palette.paper],
    [palette.warningOnLight, palette.paper],
    [palette.errorOnLight, palette.paper],
    [palette.goldInk, palette.paper],
  ];
  for (const [foreground, background] of pairs) {
    assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background}`);
  }
});

test('the crash adapter defaults to a no-op and can be replaced without a key', () => {
  const seen: string[] = [];
  reportCrash(new Error('access_token=secret'), 'react');
  setCrashAdapter({
    captureException(_error, context) {
      seen.push(context.source);
    },
  });
  reportCrash(new Error('boom'), 'react');
  assert.deepEqual(seen, ['react']);
  setCrashAdapter(null);
});
