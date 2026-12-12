/**
 * Shared text-entry props so every form keeps the field above the keyboard
 * and offers the right autofill / return-key behavior.
 *
 * Screens wrap these fields in KeyboardAvoidingView (behavior
 * `iosKeyboardBehavior` on iOS) and a ScrollView with
 * keyboardShouldPersistTaps="handled". A tap outside the field calls
 * Keyboard.dismiss. The iOS number pad has no return key, so the OTP field
 * still sets returnKeyType for Android and relies on the next field plus
 * the scroll view on iOS.
 */

export const iosKeyboardBehavior = 'padding' as const;

export const emailEntry = {
  autoCapitalize: 'none',
  autoCorrect: false,
  spellCheck: false,
  keyboardType: 'email-address',
  textContentType: 'emailAddress',
  autoComplete: 'email',
  returnKeyType: 'next',
} as const;

export const passwordEntry = {
  autoCapitalize: 'none',
  autoCorrect: false,
  spellCheck: false,
  secureTextEntry: true,
  textContentType: 'password',
  autoComplete: 'current-password',
  returnKeyType: 'go',
} as const;

export const newPasswordEntry = {
  autoCapitalize: 'none',
  autoCorrect: false,
  spellCheck: false,
  secureTextEntry: true,
  textContentType: 'newPassword',
  autoComplete: 'new-password',
  returnKeyType: 'go',
} as const;

export const otpEntry = {
  autoCapitalize: 'none',
  autoCorrect: false,
  spellCheck: false,
  keyboardType: 'number-pad',
  textContentType: 'oneTimeCode',
  autoComplete: 'one-time-code',
  returnKeyType: 'next',
} as const;

export const discountEntry = {
  autoCapitalize: 'characters',
  autoCorrect: false,
  spellCheck: false,
  keyboardType: 'default',
  textContentType: 'none',
  autoComplete: 'off',
  returnKeyType: 'done',
} as const;

export const searchEntry = {
  autoCapitalize: 'none',
  autoCorrect: false,
  spellCheck: false,
  keyboardType: 'default',
  textContentType: 'none',
  autoComplete: 'off',
  returnKeyType: 'search',
} as const;
