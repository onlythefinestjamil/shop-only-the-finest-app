import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AUTH_STATE_TTL_MS,
  buildSocialLoginUrl,
  createAuthState,
  createSocialAttemptGate,
  parseAuthReturn,
  socialSessionFailureMessage,
  statesMatch,
  tokenFromDeepLink,
} from '../lib/authToken';

const STATE = '0123456789abcdef0123456789abcdef';
const TOKEN = 'abcdefghijklmnopqrstuvwxyz';
const NOW = 1_700_000_000_000;

function session(url: string) {
  return { type: 'success', url, source: 'openAuthSessionAsync' as const };
}

test('the fragment token wins, and a deep link never yields a token', () => {
  const url = `onlythefinest://auth?access_token=querytokenquerytoken&state=other#access_token=${TOKEN}&state=${STATE}`;
  assert.equal(parseAuthReturn(url).accessToken, TOKEN);
  assert.equal(parseAuthReturn(url).state, STATE);
  assert.equal(tokenFromDeepLink(url), null);
  assert.equal(tokenFromDeepLink(`https://www.shoponlythefinest.com/auth?access_token=${TOKEN}`), null);
  assert.equal(parseAuthReturn('not a url').accessToken, null);
});

test('a session token requires a live one-time state from openAuthSessionAsync', () => {
  const gate = createSocialAttemptGate();
  const bytes = Uint8Array.from(Buffer.from(STATE, 'hex'));
  assert.equal(gate.begin(NOW, bytes), STATE);
  const url = `onlythefinest://auth?access_token=querytokenquerytoken&state=other#access_token=${TOKEN}&state=${STATE}`;
  assert.equal(gate.accept(session(url), NOW + AUTH_STATE_TTL_MS - 1), TOKEN);

  const replay = createSocialAttemptGate();
  replay.begin(NOW, bytes);
  assert.equal(replay.accept(session(url), NOW), TOKEN);
  assert.equal(replay.accept(session(url), NOW), null);

  const expired = createSocialAttemptGate();
  expired.begin(NOW, bytes);
  assert.equal(expired.accept(session(url), NOW + AUTH_STATE_TTL_MS), null);

  const mismatch = createSocialAttemptGate();
  mismatch.begin(NOW, bytes);
  assert.equal(mismatch.accept(session(`onlythefinest://auth#access_token=${TOKEN}&state=ffffffffffffffffffffffffffffffff`), NOW), null);
  assert.equal(mismatch.accept(session(url), NOW), null);

  const stray = createSocialAttemptGate();
  stray.begin(NOW, bytes);
  assert.equal(stray.accept({ type: 'success', url, source: 'deep-link' }, NOW), null);

  const short = createSocialAttemptGate();
  short.begin(NOW, bytes);
  assert.equal(short.accept(session(`onlythefinest://auth#access_token=short&state=${STATE}`), NOW), null);

  const foreign = createSocialAttemptGate();
  foreign.begin(NOW, bytes);
  assert.equal(foreign.accept(session(`https://evil.example/auth#access_token=${TOKEN}&state=${STATE}`), NOW), null);

  const httpsReturn = createSocialAttemptGate();
  httpsReturn.begin(NOW, bytes);
  assert.equal(
    httpsReturn.accept(session(`https://www.shoponlythefinest.com/auth?access_token=querytokenquerytoken#access_token=${TOKEN}&state=${STATE}`), NOW),
    TOKEN,
  );
});

test('each auth state is random, and login does not use the website auth page', () => {
  const first = createAuthState();
  const second = createAuthState();
  assert.match(first, /^[0-9a-f]{32}$/);
  assert.notEqual(first, second);
  assert.equal(statesMatch(STATE, STATE), true);
  assert.equal(statesMatch(STATE, `${STATE.slice(0, -1)}a`), false);
  assert.equal(statesMatch(null, STATE), false);
  const apple = buildSocialLoginUrl('https://www.shoponlythefinest.com/', 'app-id', 'apple', STATE);
  const facebook = buildSocialLoginUrl('https://www.shoponlythefinest.com', 'app id', 'facebook', STATE);
  const google = buildSocialLoginUrl('https://www.shoponlythefinest.com', 'app-id', 'google', STATE);
  assert.match(apple, /\/api\/apps\/auth\/apple\/login/);
  assert.match(facebook, /\/api\/apps\/auth\/facebook\/login/);
  assert.match(google, /https:\/\/shoponlythefinest.com\/api\/apps\/auth\/login/);
  assert.equal(google.includes('/auth/google'), false);
  assert.match(google, /from_url=onlythefinest%3A%2F%2Fauth/);
  assert.equal(google.includes('from_url=https'), false);
  assert.match(facebook, /app_id=app%20id/);
  assert.throws(() => buildSocialLoginUrl('https://shoponlythefinest.com', 'app-id', 'google', 'short'), /per-attempt state/);
});

test('a dismissed social session does not promise another sign-in', () => {
  assert.equal(socialSessionFailureMessage('cancel'), 'Sign-in did not return to the app.');
  assert.equal(socialSessionFailureMessage('dismiss'), socialSessionFailureMessage('cancel'));
  assert.equal(socialSessionFailureMessage('locked'), 'Sign-in did not return a session.');
});
