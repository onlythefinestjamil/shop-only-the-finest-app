/**
 * EAS hook: link expo-dev-client only for the development profile.
 * The committed package.json excludes it, so local prebuild and store builds stay store-safe.
 * Runs only on EAS (EAS_BUILD=true), before npm install.
 */
const fs = require('fs');
const path = require('path');

const DEV_CLIENT_PACKAGES = ['expo-dev-client', 'expo-dev-launcher', 'expo-dev-menu'];

if (process.env.EAS_BUILD !== 'true') {
  process.exit(0);
}

const packagePath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
pkg.expo = pkg.expo && typeof pkg.expo === 'object' ? pkg.expo : {};
pkg.expo.autolinking = pkg.expo.autolinking && typeof pkg.expo.autolinking === 'object' ? pkg.expo.autolinking : {};
const current = Array.isArray(pkg.expo.autolinking.exclude) ? pkg.expo.autolinking.exclude.filter((name) => typeof name === 'string') : [];

if (process.env.EAS_BUILD_PROFILE === 'development') {
  pkg.expo.autolinking.exclude = current.filter((name) => !DEV_CLIENT_PACKAGES.includes(name));
} else {
  pkg.expo.autolinking.exclude = [...new Set([...current, ...DEV_CLIENT_PACKAGES])];
}

fs.writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
