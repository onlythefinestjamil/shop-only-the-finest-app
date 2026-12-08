import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAccessToken } from '../lib/authToken';

test('prefers the token in the fragment over the query string', () => {
  const token = readAccessToken('https://www.shoponlythefinest.com/auth?access_token=query#access_token=fragment');
  assert.equal(token, 'fragment');
});

test('still reads a query token because the auth server appends one', () => {
  assert.equal(
    readAccessToken('onlythefinest://auth?access_token=abc123'),
    'abc123',
  );
});

test('returns null when the callback has no token', () => {
  assert.equal(readAccessToken('https://www.shoponlythefinest.com/auth'), null);
  assert.equal(readAccessToken('not a url'), null);
});
