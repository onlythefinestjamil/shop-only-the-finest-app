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
