# Only The Finest — Mobile App

Premium streetwear shop for **Only The Finest** (shoponlythefinest.com). Instagram is [@shoponlythefinest](https://www.instagram.com/shoponlythefinest/). TikTok and YouTube stay off this app: there is no verified Shop OTF account on those networks.
Expo SDK 57, React Native, and expo-router. The catalog uses the Shopify Storefront API. Membership uses the website's Stripe functions. `npm run web` builds the same app for the browser.

The live website still runs from `only-the-finest-app`. `legacy/web-storefront/` is a reference copy of that repo's Base44 backend and is not deployed from here.

## Tabs

Shop, Lookbook, Cart, Ambassador, and Profile. Product detail, membership, about, FAQ, contact, and legal are stack screens.

## Architecture

```
app/
├── _layout.tsx              # Theme, error boundary, auth, cart, catalog
├── (tabs)/                  # Shop, Lookbook, Cart, Ambassador, Profile
├── product/[id].tsx         # Variant selection and checkout
├── legal.tsx                # Privacy, terms, account deletion
├── about.tsx / faq.tsx / contact.tsx
└── membership.tsx           # Same Stripe membership as the website. US link-out. No second store subscription.
lib/
├── config.ts                # Production default, staging switch
├── shopify.ts               # Base44 catalog + seedCatalog.json
├── catalogMapping.ts        # Inventory, options, variant matching
├── authSession.ts           # Keychain session
└── launchFlags.ts           # Membership and catalog-proxy decisions
```

## Configuration

Copy `.env.example` to `.env.local`.

| Variable | Role |
|---|---|
| `EXPO_PUBLIC_BASE44_APP_ID` | Public production Base44 app id. Default is the production storefront. |
| `EXPO_PUBLIC_APP_ENV` | `production` (default) or `staging`. |
| `EXPO_PUBLIC_STAGING_BASE44_APP_ID` | Staging app id. Placeholder `REPLACE_WITH_STAGING_BASE44_APP_ID` until Jamil supplies it. |
| `EXPO_PUBLIC_APP_BASE_URL` | https origin for the auth callback. |
| `EXPO_PUBLIC_PRIVACY_POLICY_URL` / `EXPO_PUBLIC_TERMS_URL` | Legal pages. |
| `EXPO_PUBLIC_CRASH_REPORTING_DSN` | Optional https collector. Leave unset. |

Preview and standalone EAS profiles set the staging env. Production sets `EXPO_PUBLIC_APP_ENV=production`. The Shopify token never goes in the app.

## Scripts

```bash
npm install
npm start
npm run typecheck
npm run lint
npm test
npm run doctor
```

GitHub Actions runs install, typecheck, lint, and test.

## Release checklist

Do not run EAS build or submit from this branch without Jamil.

1. Replace `REPLACE_WITH_STAGING_BASE44_APP_ID` before a preview or standalone build.
2. Confirm ad-hoc iOS credentials exist before an internal iOS build (`eas credentials` or `eas device:create`).
3. Keep `expo-dev-client` off store profiles. It is linked only for the development profile.
4. Privacy policy and terms links resolve. Account deletion is under Profile → Privacy and terms.
5. Fill `store/app-store.md` and `store/play-store.md` placeholders. Play submit uses the internal track. Do not commit a service-account key.
6. Host `apple-app-site-association` and `assetlinks.json` for `/auth`.
7. Membership is in-app purchase. The public Admin catalog proxy is not called. See `HANDOFF.md`.

## Security

- Shopify token: Base44 server only
- Customer tokens: `expo-secure-store`
- No secrets in git. `.env.*` is gitignored except `.env.example`
