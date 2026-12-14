# iOS launch plan

This is a decision note for Jamil Mateen Johnson / Illustrators Ent LLC. It does not add a native project, a bundle id, an EAS config, or a signing setup. The iPhone build already on his phone (EAS 61603326, bundle `com.onlythefinest.shop`) comes from `onlythefinestjamil/shop-only-the-finest-app`. Do not change that repo from this one.

The web app in this repo is a Vite + React staging storefront. Shopify sells the goods. Stripe bills memberships. Base44 holds accounts and functions.

## Two ways onto the App Store

### Capacitor wrapper of this web app

Capacitor loads this site in a native shell. The UI stays React. Native plugins can add Sign in with Apple, a privacy manifest, and a small set of device APIs.

What you get: one UI, a shorter path to a binary, and the same Shopify checkout in a browser view or an in-app browser.

What it costs: Apple Guideline 4.2 (Minimum Functionality). A wrapper that is mostly a website is a common rejection. Repackaging the shop, with no native capability beyond a web view, is the risk. A thin shell around hosted Shopify checkout is especially exposed. If the review notes say the app is a website, the answer is more native function, not a new splash screen.

### Expo rebuild

An Expo app reimplements the catalog, cart, account, and membership screens in React Native. Shopify can still be the catalog and the hosted checkout for physical goods. The binary is a real app, not a site in a web view.

What you get: a stronger 4.2 story, normal access to StoreKit, Sign in with Apple, and the privacy manifest tooling Expo already ships.

What it costs: a second UI to keep in step with this web app, a new bundle id, and a decision about which repo owns the binary. This repo should not grow an Expo project until Jamil picks that path and a bundle id.

## Guideline 4.2

4.2 asks whether the app does something an app should do, or whether it is a website in a frame. A Capacitor build that only shows this storefront is the weak case. An Expo build that has account, order history, membership status, and push or other native features is the stronger case. Neither path is started here. Jamil picks one before any native files are added.

## Memberships: Apple IAP or Stripe

Physical goods can stay on Shopify hosted checkout. That is a real-world purchase, and Apple generally allows the merchant's checkout for physical goods.

Paid memberships in this app are digital: early access, member colorways, and the Inner Circle perks in `base44/shared/membershipLifecycle.ts`. If those are bought inside the iOS app, Apple expects In-App Purchase. Stripe inside the app for that digital subscription is the rejection case. Stripe on the website, with the app only showing status for a membership bought on the web, is a product and legal choice Jamil has to make. This plan does not add StoreKit and does not remove Stripe from the web app.

## Sign in with Apple

Login today is a Base44 redirect. The providers on that screen are not in this repo. If the iOS app offers Google or another third-party login, it must also offer Sign in with Apple. That is true for a Capacitor shell and for Expo. Confirm the live login providers before choosing a plugin or an Expo auth module.

## Account deletion

Apple requires that an account created in the app can be deleted in the app. `deleteAccount` refuses paid memberships and does not cancel Stripe. It deletes Base44 profile rows and, when configured, asks Shopify and Klaviyo to delete. The Base44 login delete and the AuditLog entity are in source and are not deployed. A native app has to call that same flow, or a native equivalent, and still must not cancel a paid Stripe subscription from the client. If memberships move to Apple IAP, deletion has to follow Apple's subscription rules as well.

## Privacy manifest and permission strings

App Store Connect needs a privacy nutrition label and, for third-party SDKs that access required-reason APIs, a privacy manifest. This web app has no `PrivacyInfo.xcprivacy`.

Whatever shell is chosen has to declare:

- Name, email, and shipping address collected for the account and for Shopify checkout
- Purchase history
- Analytics only after the in-app Allow choice (`AnalyticsConsent`). The hardcoded GTM fallback in the web client should not ship in an iOS binary
- No tracking before App Tracking Transparency, if ads SDKs stay

Permission strings (`NSCameraUsageDescription` and the rest) are added only for capabilities the app actually uses. Do not add camera, photos, or location strings for a shop that does not use them. Design studio image upload, if it stays, needs a photo-library string and a manifest entry.

## Age rating

Terms require the age of majority. The privacy page says the service is not for children. Jamil should confirm 17+ or 18+ in App Store Connect. Do not mark the app as made for kids.

## What not to do from this note

- Do not add `app.json`, `app.config.ts`, `eas.json`, a bundle id, or an `ios/` directory.
- Do not run `eas build` or `eas submit`.
- Do not wrap the site and submit it as the first binary.
- Do not point an iOS build at production Shopify or live Stripe until Jamil has signed off on staging (`6ad98b5d7915f695d4ce64fe`) and on IAP versus web billing.
