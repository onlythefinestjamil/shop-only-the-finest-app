import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { AMBASSADOR_APPLY_URL, AMBASSADOR_FAQ, AMBASSADOR_LINKS, AMBASSADOR_PERKS } from '../lib/ambassadorContent';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('ambassador content stays in the app except the website form', () => {
  assert.equal(AMBASSADOR_PERKS.length, 3);
  assert.equal(AMBASSADOR_FAQ.length, 3);
  assert.equal(AMBASSADOR_APPLY_URL, 'https://www.shoponlythefinest.com/ambassador');
  assert.equal(AMBASSADOR_LINKS.filter((item) => 'route' in item && item.route === '/membership').length, 2);
  assert.equal(AMBASSADOR_LINKS.some((item) => 'url' in item && item.url.includes('affiliate-dashboard')), true);
  const screen = fs.readFileSync(path.join(ROOT, 'app/(tabs)/ambassador.tsx'), 'utf8');
  assert.equal(screen.includes('TextInput'), false);
  assert.equal(screen.includes('ambassadorContent'), true);
});
