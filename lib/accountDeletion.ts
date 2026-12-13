/** In-app deletion request. Support handles a website account. This app does not delete one. */

export const ACCOUNT_DELETION_EMAIL = 'support@shoponlythefinest.com';
export const ACCOUNT_DELETION_SUBJECT = 'Delete my Only The Finest account';

export function accountDeletionMailto(): string {
  return `mailto:${ACCOUNT_DELETION_EMAIL}?subject=${encodeURIComponent(ACCOUNT_DELETION_SUBJECT)}`;
}
