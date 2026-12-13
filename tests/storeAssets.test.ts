import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

function png(path: string) {
  const buf = fs.readFileSync(path);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('adaptive icons are square 1024 pngs', () => {
  for (const file of ['assets/adaptive-icon.png', 'assets/adaptive-icon-monochrome.png']) {
    const size = png(file);
    assert.equal(size.width, 1024);
    assert.equal(size.height, 1024);
  }
});

test('android app links and the internal play track are configured', () => {
  const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
  const filters = app.expo.android.intentFilters;
  assert.ok(Array.isArray(filters));
  const hosts = JSON.stringify(filters);
  assert.match(hosts, /shoponlythefinest\.com/);
  assert.match(hosts, /\/auth/);
  assert.match(hosts, /\/products/);
  assert.equal(app.expo.android.blockedPermissions.includes('android.permission.CAMERA'), true);
  assert.equal(app.expo.android.blockedPermissions.includes('android.permission.ACCESS_FINE_LOCATION'), true);
  const plugins = JSON.stringify(app.expo.plugins);
  assert.match(plugins, /"targetSdkVersion":36/);
  assert.match(plugins, /"compileSdkVersion":36/);
  assert.equal(plugins.includes('edgeToEdgeEnabled'), false);
  const checkout = fs.readFileSync('components/InAppCheckout.tsx', 'utf8');
  assert.match(checkout, /hardwareBackPress/);

  const eas = JSON.parse(fs.readFileSync('eas.json', 'utf8'));
  assert.equal(eas.build.production.ios.image, 'macos-tahoe-26.6-xcode-27.1');
  assert.equal(eas.build.preview.ios.image, 'macos-tahoe-26.6-xcode-27.1');
  assert.equal(eas.submit.production.android.track, 'internal');
  assert.equal(eas.submit.preview.android.track, 'internal');
  assert.equal(JSON.stringify(eas).includes('serviceAccountKey'), false);
});
