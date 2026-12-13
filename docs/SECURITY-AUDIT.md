# Storage and auth audit

Read-only review of this branch. No secrets were added. No store build was made.

## Where data lives

| Data | Store | Why |
|---|---|---|
| Base44 access token | `expo-secure-store` key `otf.base44.access_token` | Credential. A legacy AsyncStorage copy is moved once and deleted. |
| Password | Memory only, on the sign-in form, with `secureTextEntry` | Not written to disk or logs. |
| Cart | AsyncStorage `@otf/cart` | Product titles, prices, variant ids. Not a credential. Juke lines are dropped on load. Quantity is capped. |
| Favorites | AsyncStorage `@otf/favorites` | Product handles. Juke ids are removed. |
| Theme, welcome, recently viewed | AsyncStorage `@otf/theme`, `@otf/welcome-seen`, `@otf/recent` | Preferences and handles. |
| Checkout cookies | WebView only | `sharedCookiesEnabled` is off, so they are not copied into the app cookie jar. |

## Auth callback

Social and Base44 sign-in are off (`SOCIAL_SIGN_IN` in `lib/launchFlags.ts`, and `EXPO_PUBLIC_SOCIAL_SIGN_IN` unset). The guest launch does not open `/auth`. The website `/auth` page can carry a token in the query after a failed return, and that page loads GTM, so the app does not send shoppers there.

If the flag is later turned on, `parseAuthCallback` accepts a token only from an `openAuthSessionAsync` success result:

- the per-attempt state matches, is at most 5 minutes old, and is burned on read
- the URL is `onlythefinest://auth` or https on `shoponlythefinest.com` / `www` with path `/auth`
- no username or password in the URL
- the token is 20–4096 characters and URL-safe
- the fragment is preferred over the query string

A deep link or any other string is rejected. The URL itself is not stored. Crash reports and auth errors redact `access_token=` and `Bearer` values. A source test fails if app code logs a token or password, or writes either to AsyncStorage. The login URL's return is `onlythefinest://auth`, not the website `/auth` page.

## Deep links and WebViews

Product and collection route keys must be a handle or a numeric id. Lookbook zoom loads only https images on Shopify’s CDN or the store host. “View on site” opens only an https page on the store host.

Checkout and Design Studio load only allowlisted https hosts. Any other top-frame site opens in the system browser. `javascript:` URLs and URLs that carry `access_token` are blocked. No script is injected.

Signing out does not put the Base44 token into the checkout WebView. The sheet stays up so a payment in progress is not cancelled.

## What this audit does not close

- Social sign-in stays off for this launch. The Google redirect and the Apple association file are not required to ship the guest app.
- Account deletion is an in-app mail request. The app does not call Base44 `User.delete`.
- Inner Circle receipts are not verified on a server yet. The app does not unlock a tier from the store receipt alone. See `docs/backend/membership-iap.md`.
- The public Admin catalog proxy remains on the internet. This app does not call it. See `HANDOFF.md`.
