import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PRODUCTION_BASE44_APP_ID,
  STAGING_APP_ID_PLACEHOLDER,
  resolveRuntimeConfig,
} from '../lib/config';

test('production is the default and ignores a blank override', () => {
  const config = resolveRuntimeConfig({});
  assert.equal(config.appEnv, 'production');
  assert.equal(config.appId, PRODUCTION_BASE44_APP_ID);
  assert.equal(config.configured, true);
});

test('an explicit production app id replaces the default', () => {
  const config = resolveRuntimeConfig({ EXPO_PUBLIC_BASE44_APP_ID: 'prod-public-id' });
  assert.equal(config.appId, 'prod-public-id');
  assert.equal(config.appEnv, 'production');
});

test('staging stays unconfigured until the placeholder is replaced', () => {
  const missing = resolveRuntimeConfig({ EXPO_PUBLIC_APP_ENV: 'staging' });
  assert.equal(missing.appEnv, 'staging');
  assert.equal(missing.appId, '');
  assert.equal(missing.configured, false);
  assert.equal(missing.stagingConfigured, false);

  const placeholder = resolveRuntimeConfig({
    EXPO_PUBLIC_APP_ENV: 'staging',
    EXPO_PUBLIC_STAGING_BASE44_APP_ID: STAGING_APP_ID_PLACEHOLDER,
  });
  assert.equal(placeholder.configured, false);

  const ready = resolveRuntimeConfig({
    EXPO_PUBLIC_APP_ENV: 'staging',
    EXPO_PUBLIC_STAGING_BASE44_APP_ID: 'staging-public-id',
  });
  assert.equal(ready.appId, 'staging-public-id');
  assert.equal(ready.configured, true);
  assert.notEqual(ready.appId, PRODUCTION_BASE44_APP_ID);
});
