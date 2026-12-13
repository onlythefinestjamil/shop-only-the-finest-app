import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootRequire = createRequire(path.join(root, 'package.json'));

test('decode-uri-component stays a function query-string can call', () => {
  const queryStringPath = rootRequire.resolve('query-string');
  const decode = createRequire(queryStringPath)('decode-uri-component') as (value: string) => string;
  assert.equal(typeof decode, 'function');
  assert.equal(decode('a%20b'), 'a b');
  const queryString = rootRequire('query-string') as { parse: (value: string) => { q?: string } };
  assert.equal(queryString.parse('q=a%20b').q, 'a b');
});
