import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withRetry } from '../lib/retry';

test('retries until the call succeeds', async () => {
  let calls = 0;
  const value = await withRetry(async () => {
    calls += 1;
    if (calls < 3) throw new Error('not yet');
    return 'ok';
  }, { attempts: 3, baseDelayMs: 0 });
  assert.equal(value, 'ok');
  assert.equal(calls, 3);
});

test('throws the last error when every attempt fails', async () => {
  await assert.rejects(
    () => withRetry(async () => {
      throw new Error('down');
    }, { attempts: 2, baseDelayMs: 0 }),
    /down/,
  );
});
