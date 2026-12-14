# Files Jamil publishes on shoponlythefinest.com

Do not deploy these from the app repo. Publish them on the website, with no redirect.

The live file `https://shoponlythefinest.com/.well-known/apple-app-site-association` currently returns `{"applinks":{"apps":[],"details":[]}}`. `www.shoponlythefinest.com` answers that path with a 301, and Apple does not follow it. Until both hosts serve the file below, Sign in with Apple, Google, and Facebook cannot return to the app. Email and password still work. The app says so when the browser session does not come back.

## apple-app-site-association

Copy `apple-app-site-association` (no `.json` extension) to both:

- `https://shoponlythefinest.com/.well-known/apple-app-site-association`
- `https://www.shoponlythefinest.com/.well-known/apple-app-site-association`

Serve `Content-Type: application/json`. The www URL must be 200, not a redirect to the apex host.

`appID` is Team ID `W2SX6LJGC5` plus bundle id `com.onlythefinest.shop`.

## assetlinks.json

Copy `assetlinks.json` to both:

- `https://shoponlythefinest.com/.well-known/assetlinks.json`
- `https://www.shoponlythefinest.com/.well-known/assetlinks.json`

Replace `REPLACE_WITH_APP_SIGNING_SHA256` with the SHA-256 of the Play app-signing certificate from Play Console or `eas credentials`. Do not commit the real fingerprint into the app repo if it is treated as a signing artifact. This placeholder file is the template only.

Android App Links for `/auth`, `/product`, `/products`, `/collections`, `/cart`, `/membership`, and the policy paths stay unverified until that fingerprint is published. `/membership` is the Stripe return path. It is not published on the live site from this repo. `/products/{handle}` is the Shopify path. The app redirects it to `/product/{handle}`.

## /auth

Host `auth.html` at `https://www.shoponlythefinest.com/auth` and `https://shoponlythefinest.com/auth`.

Serve that file by itself. Do not wrap it in the storefront template. The storefront scripts read `access_token` from the query string. This page has no external scripts. Its one inline script moves the token into the URL fragment, which the app prefers, and removes the query string.

The universal link still has to open the app. This page is only the fallback when the association file is missing or the app is not installed.
