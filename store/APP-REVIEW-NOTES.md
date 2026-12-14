# App Review notes

This build does not create an account. Shoppers browse and check out as guests. There is no demo password in git.

## What the reviewer can do

1. Open Shop. The first launch shows a short welcome, then the catalog.
2. Open a product, pick options, and add it to the cart.
3. Checkout opens Shopify inside the app for physical goods. Membership is the same Stripe subscription as shoponlythefinest.com. On the US storefront the app links out to Stripe Checkout or to the website membership page. It does not charge a separate in-app subscription.
4. Profile is Settings. Request account deletion is on that screen. The same request is under Privacy and terms.

## Sign-in

Social and Base44 sign-in stay behind `SOCIAL_SIGN_IN` in `lib/launchFlags.ts`, which is `off`. The env name `EXPO_PUBLIC_SOCIAL_SIGN_IN` also stays unset. The guest launch does not show Google, Apple, Facebook, or email sign-in, and it does not open `/auth`.

## Payments

Physical products use the Shopify checkout WebView. That is the existing store checkout for physical goods, not an in-app purchase.

Membership is a digital subscription shared with shoponlythefinest.com. The US storefront shows an external link to Stripe Checkout (or to the website membership page, which starts that same Checkout). Guideline 3.1.1(a) does not require an External Purchase Link entitlement for buttons and links on the United States storefront. The link is hidden when the storefront country is missing or is not US. No separate auto-renewable subscription is offered in this build, because a store subscription would not be the same Stripe membership. Jamil has not enrolled the Play external-content-links program from this repo. Juke The Movement merch is not in this app.

## External membership link

- Where: Membership.
- US storefront: "Continue to Stripe" leaves the app for Stripe Checkout, or opens https://shoponlythefinest.com/membership when the app has no website session.
- Other storefronts: the buttons stay disabled and the screen says checkout is limited to the US storefront.
- The app does not unlock a tier from the return URL alone. Status comes from the website account.

## Account deletion

Path: Profile → Settings → Request account deletion. The same control is at Profile → Privacy and terms → Delete account → Request account deletion. It opens a mail request to support@shoponlythefinest.com with the subject "Delete my Only The Finest account". The app does not call Base44 User.delete. The app does not create the account, so a website account is deleted when support acts on that email.
