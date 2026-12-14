import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ADMIN_CATALOG_PROXY,
  FAVORITES_SYNC,
  EXTERNAL_MEMBERSHIP_CHECKOUT,
  MEMBERSHIP_CHECKOUT,
  MEMBERSHIP_IAP,
  MEMBERSHIP_RECEIPT,
  ORDER_TRACKING,
  PUSH_NOTIFICATIONS,
  HERO_3D_VIEWER,
  SOCIAL_SIGN_IN,
  STOREFRONT_DIRECT,
  hero3dViewerEnabled,
  directStorefrontEnabled,
  adminCatalogProxyEnabled,
  favoritesSyncEnabled,
  membershipIapEnabled,
  membershipReceiptEnabled,
  membershipPurchaseEnabled,
  orderTrackingReady,
  pushNotificationsEnabled,
  socialSignInEnabled,
  socialSignInEnvEnabled,
} from '../lib/launchFlags';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE_DIRS = ['app', 'components', 'lib', 'plugins', 'scripts'];

function sourceFiles(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(abs, entry.name);
    if (entry.isDirectory()) return sourceFiles(path.relative(ROOT, full));
    return /\.(ts|tsx|js|jsx)$/.test(entry.name) ? [full] : [];
  });
}

test('membership is the shared Stripe subscription and the catalog proxy stays unused', () => {
  assert.equal(MEMBERSHIP_CHECKOUT, 'stripe');
  assert.equal(MEMBERSHIP_IAP, 'off');
  assert.equal(MEMBERSHIP_RECEIPT, 'off');
  assert.equal(membershipReceiptEnabled(), false);
  assert.equal(EXTERNAL_MEMBERSHIP_CHECKOUT, 'us');
  assert.equal(membershipIapEnabled(), false);
  assert.equal(ADMIN_CATALOG_PROXY, 'leave-as-is');
  assert.equal(membershipPurchaseEnabled(), true);
  assert.equal(adminCatalogProxyEnabled(), false);
  assert.equal(FAVORITES_SYNC, 'local');
  assert.equal(ORDER_TRACKING, 'scaffold');
  assert.equal(PUSH_NOTIFICATIONS, 'off');
  assert.equal(favoritesSyncEnabled(), false);
  assert.equal(orderTrackingReady(), false);
  assert.equal(pushNotificationsEnabled(), false);
  assert.equal(STOREFRONT_DIRECT, 'off');
  assert.equal(directStorefrontEnabled(), false);
  assert.equal(SOCIAL_SIGN_IN, 'off');
  assert.equal(socialSignInEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: 'true' }), false);
  assert.equal(socialSignInEnvEnabled({}), false);
  assert.equal(socialSignInEnvEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: '' }), false);
  assert.equal(socialSignInEnvEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: 'false' }), false);
  assert.equal(socialSignInEnvEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: 'yes' }), false);
  assert.equal(socialSignInEnvEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: 'true' }), true);
  assert.equal(socialSignInEnvEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: 'TRUE' }), true);
  assert.equal(socialSignInEnvEnabled({ EXPO_PUBLIC_SOCIAL_SIGN_IN: '1' }), true);
  assert.equal(HERO_3D_VIEWER, 'off');
  const previousHero = process.env.EXPO_PUBLIC_HERO_3D;
  delete process.env.EXPO_PUBLIC_HERO_3D;
  assert.equal(hero3dViewerEnabled(), false);
  if (previousHero === undefined) delete process.env.EXPO_PUBLIC_HERO_3D;
  else process.env.EXPO_PUBLIC_HERO_3D = previousHero;
  assert.equal(hero3dViewerEnabled({}), false);
  assert.equal(hero3dViewerEnabled({ EXPO_PUBLIC_HERO_3D: '' }), false);
  assert.equal(hero3dViewerEnabled({ EXPO_PUBLIC_HERO_3D: 'yes' }), false);
  assert.equal(hero3dViewerEnabled({ EXPO_PUBLIC_HERO_3D: 'false' }), false);
  assert.equal(hero3dViewerEnabled({ EXPO_PUBLIC_HERO_3D: 'true' }), true);
  assert.equal(hero3dViewerEnabled({ EXPO_PUBLIC_HERO_3D: 'TRUE' }), true);
  assert.equal(hero3dViewerEnabled({ EXPO_PUBLIC_HERO_3D: '1' }), true);
});

test('app code does not reference the public admin catalog proxy', () => {
  for (const dir of CODE_DIRS) {
    for (const file of sourceFiles(dir)) {
      const text = fs.readFileSync(file, 'utf8');
      assert.equal(text.includes('onrender.com'), false, file);
      assert.equal(/\bCATALOG_PROXY\b/.test(text), false, file);
    }
  }
});
