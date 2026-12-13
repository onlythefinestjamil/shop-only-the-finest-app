import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSocialLoginUrl, readAccessToken, socialSessionFailureMessage } from '../lib/authToken';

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

test('apple and facebook use their own login path', () => {
  const apple = buildSocialLoginUrl('https://www.shoponlythefinest.com/', 'app-id', 'apple');
  const facebook = buildSocialLoginUrl('https://www.shoponlythefinest.com', 'app id', 'facebook');
  const google = buildSocialLoginUrl('https://www.shoponlythefinest.com', 'app-id', 'google');
  assert.match(apple, /\/api\/apps\/auth\/apple\/login/);
  assert.match(facebook, /\/api\/apps\/auth\/facebook\/login/);
  assert.match(google, /\/api\/apps\/auth\/login/);
  assert.equal(google.includes('/auth/google'), false);
  assert.match(apple, /from_url=https%3A%2F%2Fwww\.shoponlythefinest\.com%2Fauth/);
  assert.match(facebook, /app_id=app%20id/);
});

test('a dismissed social session explains the missing return file', () => {
  const message = socialSessionFailureMessage('cancel');
  assert.match(message, /Email and password still work/);
  assert.match(message, /Google Cloud/);
  assert.match(message, /Apple association file/);
});

test('returns null when the callback has no token', () => {
  assert.equal(readAccessToken('https://www.shoponlythefinest.com/auth'), null);
  assert.equal(readAccessToken('https://www.shoponlythefinest.com/auth#'), null);
  assert.equal(readAccessToken('not a url'), null);
  assert.equal(socialSessionFailureMessage('dismiss'), socialSessionFailureMessage('cancel'));
  assert.equal(socialSessionFailureMessage('locked'), 'Sign-in did not return a session.');
});
