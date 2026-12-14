import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function filesIn(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(abs, entry.name);
    if (entry.isDirectory()) return filesIn(path.relative(ROOT, full));
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

test('signed-in deletion uses the live user record, and profile does not open provider buttons', () => {
  const sources = [...filesIn('app'), ...filesIn('lib'), ...filesIn('components')];
  for (const file of sources) {
    const text = fs.readFileSync(file, 'utf8');
    const allowed = file.endsWith(`${path.sep}lib${path.sep}authSession.ts`);
    if (allowed) continue;
    assert.equal(text.includes('User.delete'), false, file);
    assert.equal(text.includes('entities.User'), false, file);
    assert.equal(/invoke\(\s*['"]confirmMembershipReceipt['"]/.test(text), false, file);
  }
  const session = fs.readFileSync(path.join(ROOT, 'lib/authSession.ts'), 'utf8');
  assert.match(session, /entities\.User\.delete/);
  const profile = fs.readFileSync(path.join(ROOT, 'app/(tabs)/profile.tsx'), 'utf8');
  assert.equal(profile.includes('loginSocial'), false);
  assert.equal(profile.includes('logo-google'), false);
  assert.equal(profile.includes('openAuthSessionAsync'), false);
  assert.equal(profile.includes('Request account deletion') || profile.includes('deleteRequest'), true);
  assert.equal(profile.includes('Settings') || profile.includes('settings'), true);
  const gate = session.indexOf('if (!socialSignInEnabled()) return guestOnly();');
  const browser = session.indexOf('WebBrowser.openAuthSessionAsync');
  assert.equal(gate !== -1 && browser !== -1 && gate < browser, true);
  const notes = fs.readFileSync(path.join(ROOT, 'store/APP-REVIEW-NOTES.md'), 'utf8');
  assert.match(notes, /Request account deletion/);
  assert.match(notes, /Settings/);
  assert.match(notes, /entities\.User\.delete/);
  assert.match(notes, /confirmMembershipReceipt/);
  const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /gitleaks_8\.24\.3_linux_x64\.tar\.gz/);
  assert.match(ci, /gitleaks" detect/);
  assert.match(ci, /npm audit --audit-level=high/);
  const dependabot = fs.readFileSync(path.join(ROOT, '.github/dependabot.yml'), 'utf8');
  assert.match(dependabot, /package-ecosystem: npm/);
  assert.match(dependabot, /package-ecosystem: github-actions/);
  assert.match(dependabot, /interval: weekly/);
});

test('app source does not log tokens or passwords, and passwords stay out of storage keys', () => {
  const sources = [...filesIn('app'), ...filesIn('lib'), ...filesIn('components')];
  for (const file of sources) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(/console\.(log|debug|info|warn)\([^)]*access_token/i.test(text), false, file);
    assert.equal(/console\.(log|debug|info|warn)\([^)]*password/i.test(text), false, file);
    assert.equal(/AsyncStorage\.setItem\([^)]*access_token/i.test(text), false, file);
    assert.equal(/AsyncStorage\.setItem\([^)]*password/i.test(text), false, file);
  }
});
