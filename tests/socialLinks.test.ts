import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { INSTAGRAM_AT, INSTAGRAM_HANDLE, INSTAGRAM_URL, SHOP_SOCIAL_LINKS } from '../lib/socialLinks';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'legacy']);

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) return [];
      return walk(full);
    }
    return [full];
  });
}

test('shop socials keep Instagram on shoponlythefinest and omit TikTok and YouTube', () => {
  assert.equal(INSTAGRAM_HANDLE, 'shoponlythefinest');
  assert.equal(INSTAGRAM_AT, '@shoponlythefinest');
  assert.equal(INSTAGRAM_URL, 'https://www.instagram.com/shoponlythefinest/');
  assert.deepEqual(SHOP_SOCIAL_LINKS.map((link) => link.id), ['instagram']);
  assert.equal(SHOP_SOCIAL_LINKS.some((link) => /tiktok|youtube/i.test(link.url)), false);
});

test('app screens show the Instagram link and do not open Juke socials', () => {
  const screens = [
    'app/about.tsx',
    'app/contact.tsx',
    'app/(tabs)/profile.tsx',
    'app/(tabs)/shop.tsx',
    'components/SocialLinks.tsx',
  ];
  for (const file of screens) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.equal(text.includes('SocialLinks'), true, file);
  }
  const html = fs.readFileSync(path.join(ROOT, 'app/+html.tsx'), 'utf8');
  assert.equal(html.includes('@shoponlythefinest'), true);
});

test('repo source does not keep the old Instagram handle or Juke social URLs', () => {
  const oldHandle = ['onlythefinest', 'threads'].join('');
  const jukeTikTok = ['tiktok.com/@', 'jukethemovement'].join('');
  const jukeYouTube = ['youtube.com/@', 'jukethemovement'].join('');
  const jukeInstagram = ['instagram.com/', 'jukethemovement'].join('');
  for (const file of walk(ROOT)) {
    if (!/\.(ts|tsx|js|jsx|json|md|html|txt)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    assert.equal(text.includes(oldHandle), false, rel);
    assert.equal(text.toLowerCase().includes(jukeTikTok), false, rel);
    assert.equal(text.toLowerCase().includes(jukeYouTube), false, rel);
    assert.equal(text.toLowerCase().includes(jukeInstagram), false, rel);
  }
});
