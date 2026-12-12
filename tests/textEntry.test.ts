import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  discountEntry,
  emailEntry,
  iosKeyboardBehavior,
  newPasswordEntry,
  otpEntry,
  passwordEntry,
  searchEntry,
} from '../lib/textEntry';

test('text entry uses padding on iOS and the right autofill types', () => {
  assert.equal(iosKeyboardBehavior, 'padding');

  assert.equal(emailEntry.keyboardType, 'email-address');
  assert.equal(emailEntry.textContentType, 'emailAddress');
  assert.equal(emailEntry.autoComplete, 'email');
  assert.equal(emailEntry.autoCapitalize, 'none');
  assert.equal(emailEntry.returnKeyType, 'next');

  assert.equal(passwordEntry.secureTextEntry, true);
  assert.equal(passwordEntry.textContentType, 'password');
  assert.equal(passwordEntry.autoComplete, 'current-password');
  assert.equal(passwordEntry.returnKeyType, 'go');

  assert.equal(newPasswordEntry.textContentType, 'newPassword');
  assert.equal(newPasswordEntry.autoComplete, 'new-password');
  assert.equal(newPasswordEntry.returnKeyType, 'go');

  assert.equal(otpEntry.keyboardType, 'number-pad');
  assert.equal(otpEntry.textContentType, 'oneTimeCode');
  assert.equal(otpEntry.autoComplete, 'one-time-code');
  assert.equal(otpEntry.returnKeyType, 'next');

  assert.equal(discountEntry.autoCapitalize, 'characters');
  assert.equal(discountEntry.autoComplete, 'off');
  assert.equal(discountEntry.returnKeyType, 'done');

  assert.equal(searchEntry.autoCapitalize, 'none');
  assert.equal(searchEntry.returnKeyType, 'search');
  assert.equal(searchEntry.autoComplete, 'off');
});
